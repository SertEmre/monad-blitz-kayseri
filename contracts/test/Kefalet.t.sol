// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {Kefalet} from "../src/Kefalet.sol";

/// Parayı reddeden ya da gaz yakan alıcı (kefil veya borçlu rolünde).
contract Receiver {
    Kefalet public k;
    uint8 public mode; // 0 kabul, 1 revert, 2 gaz yak

    constructor(Kefalet k_) {
        k = k_;
    }

    function setMode(uint8 m) external {
        mode = m;
    }

    function fund(uint256 id) external payable {
        k.fundLoan{value: msg.value}(id);
    }

    function request(uint128 p, uint8 n, uint64 iv) external payable returns (uint256) {
        return k.requestLoan{value: msg.value}(p, n, iv, address(0));
    }

    function withdraw() external {
        k.withdraw();
    }

    receive() external payable {
        if (mode == 1) revert("no");
        if (mode == 2) {
            while (true) {}
        }
    }
}

/// Ödeme alınca yeniden girmeye çalışan saldırgan borçlu.
contract Reenterer {
    Kefalet public k;
    uint256 public target;
    bool public reentered;

    constructor(Kefalet k_) {
        k = k_;
    }

    function request(uint128 p, uint8 n, uint64 iv) external payable returns (uint256 id) {
        id = k.requestLoan{value: msg.value}(p, n, iv, address(0));
        target = id;
    }

    function withdraw() external {
        k.withdraw();
    }

    receive() external payable {
        if (!reentered) {
            reentered = true;
            k.cancelRequest(target); // Reentrancy ile revert etmeli
        }
    }
}

contract KefaletTest is Test {
    Kefalet k;
    address treasury = makeAddr("treasury");
    address borrower = makeAddr("borrower");
    address guarantor = makeAddr("guarantor");
    address guarantor2 = makeAddr("guarantor2");
    address stranger = makeAddr("stranger");

    uint128 constant P = 10 ether;
    uint64 constant IV = 60;

    address[] actors;

    function setUp() public {
        k = new Kefalet(treasury);
        vm.warp(1_000_000);
        address[5] memory a = [borrower, guarantor, guarantor2, stranger, treasury];
        for (uint256 i; i < a.length; ++i) {
            vm.deal(a[i], 1000 ether);
            actors.push(a[i]);
        }
        actors.push(address(this)); // receive yok → reportDefault bounty'si pending'e düşer
    }

    // ------------------------------------------------------------ yardımcılar
    function _request(address b, uint128 p, uint8 n, uint64 iv, address designated) internal returns (uint256) {
        uint128 c = k.collateralFor(p);
        vm.prank(b);
        return k.requestLoan{value: c}(p, n, iv, designated);
    }

    function _fund(address g, uint256 id) internal {
        uint128 p = k.getLoan(id).principal;
        vm.prank(g);
        k.fundLoan{value: p}(id);
    }

    function _open(address b, address g, uint128 p, uint8 n) internal returns (uint256 id) {
        id = _request(b, p, n, IV, address(0));
        _fund(g, id);
    }

    function _repayAll(address payer, uint256 id) internal {
        Kefalet.Loan memory l = k.getLoan(id);
        vm.prank(payer);
        k.repayAll{value: l.totalDue - l.repaid}(id);
    }

    function _pendingSum() internal view returns (uint256 s) {
        for (uint256 i; i < actors.length; ++i) s += k.pending(actors[i]);
    }

    function _assertInvariant() internal view {
        uint256 locked;
        uint256 n = k.loanCount();
        for (uint256 i; i < n; ++i) {
            Kefalet.Loan memory l = k.getLoan(i);
            if (l.status == Kefalet.Status.Requested || l.status == Kefalet.Status.Active) locked += l.collateral;
        }
        assertEq(address(k).balance, locked + k.feesAccrued() + _pendingSum(), "invariant");
    }

    // ------------------------------------------------------------ 1. mutlu yol
    function test_happyPath_installments() public {
        uint256 b0 = borrower.balance;
        uint256 g0 = guarantor.balance;
        uint256 id = _request(borrower, P, 3, IV, guarantor);
        assertEq(borrower.balance, b0 - 1.5 ether);

        _fund(guarantor, id);
        assertEq(borrower.balance, b0 - 1.5 ether + 9.8 ether);
        assertEq(k.feesAccrued(), 0.2 ether);
        assertEq(k.nextDueAt(id), uint64(block.timestamp) + IV);

        Kefalet.Loan memory l = k.getLoan(id);
        assertEq(l.totalDue, 11 ether);
        uint128 inst = k.amountDue(id);
        assertEq(inst, 3666666666666666667);

        for (uint8 i; i < 3; ++i) {
            uint128 due = k.amountDue(id);
            vm.prank(borrower);
            k.payInstallment{value: due}(id);
            _assertInvariant();
        }
        l = k.getLoan(id);
        assertEq(uint8(l.status), uint8(Kefalet.Status.Repaid));
        assertEq(l.repaid, 11 ether);
        assertEq(k.amountDue(id), 0);
        assertEq(k.nextDueAt(id), 0);

        // borçlu: -1.5 +9.8 -11 +1.5 = -1.2 ; kefil: -10 + 11 = +1
        assertEq(borrower.balance, b0 - 1.2 ether);
        assertEq(guarantor.balance, g0 + 1 ether);

        Kefalet.Profile memory pr = k.profileOf(borrower);
        assertEq(pr.rep, 1);
        assertEq(pr.repaidCount, 1);
        assertEq(pr.uniqueGuarantors, 1);
        assertEq(pr.openLoans, 0);
        assertEq(pr.borrowedTotal, P);
        assertEq(k.profileOf(guarantor).guaranteedCount, 1);
        assertEq(k.premiumBpsFor(borrower), 800);
        assertTrue(k.repCredited(borrower, guarantor));

        // fee
        uint256 t0 = treasury.balance;
        vm.prank(treasury);
        k.withdrawFees();
        assertEq(treasury.balance, t0 + 0.2 ether);
        assertEq(address(k).balance, 0);
    }

    function test_repayAll() public {
        uint256 id = _open(borrower, guarantor, P, 3);
        uint128 due = k.amountDue(id);
        vm.prank(borrower);
        k.payInstallment{value: due}(id);
        _repayAll(borrower, id);
        Kefalet.Loan memory l = k.getLoan(id);
        assertEq(uint8(l.status), uint8(Kefalet.Status.Repaid));
        assertEq(l.paidCount, 3);
        assertEq(l.repaid, l.totalDue);
        assertEq(k.profileOf(borrower).rep, 1);
        _assertInvariant();
    }

    function test_repayAll_wrongValue() public {
        uint256 id = _open(borrower, guarantor, P, 3);
        vm.prank(borrower);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongValue.selector, 11 ether, 10 ether));
        k.repayAll{value: 10 ether}(id);
    }

    function test_thirdPartyPays_repToBorrower() public {
        uint256 id = _open(borrower, guarantor, P, 1);
        uint256 b0 = borrower.balance;
        _repayAll(stranger, id);
        assertEq(k.profileOf(borrower).rep, 1);
        assertEq(k.profileOf(stranger).rep, 0);
        assertEq(borrower.balance, b0 + 1.5 ether); // teminat borçluya
    }

    // ------------------------------------------------------------ 2. temerrüt
    function test_default_bountyAndRep() public {
        uint256 id = _open(borrower, guarantor, P, 3);
        uint128 due = k.amountDue(id);
        vm.prank(borrower);
        k.payInstallment{value: due}(id);

        uint64 after_ = k.nextDueAt(id) + k.graceOf(IV);
        vm.warp(after_ + 1);
        assertTrue(k.isDefaultable(id));
        uint256 s0 = stranger.balance;
        uint256 g0 = guarantor.balance;
        vm.prank(stranger);
        k.reportDefault(id);

        assertEq(stranger.balance - s0, 0.075 ether);
        assertEq(guarantor.balance - g0, 1.425 ether);
        Kefalet.Profile memory pr = k.profileOf(borrower);
        assertEq(pr.rep, -2);
        assertEq(pr.defaultedCount, 1);
        assertEq(pr.openLoans, 0);
        assertEq(uint8(k.getLoan(id).status), uint8(Kefalet.Status.Defaulted));
        assertEq(k.premiumBpsFor(borrower), 1000); // negatif itibar primi artırmaz
        _assertInvariant();

        // temerrüt sonrası ödeme yok
        vm.prank(borrower);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongStatus.selector, Kefalet.Status.Defaulted));
        k.repayAll{value: 0}(id);
    }

    function test_default_guarantorReportsGetsAll() public {
        uint256 id = _open(borrower, guarantor, 0.5 ether, 1);
        vm.warp(block.timestamp + IV + 11);
        uint256 g0 = guarantor.balance;
        vm.prank(guarantor);
        k.reportDefault(id);
        assertEq(guarantor.balance - g0, 0.075 ether);
    }

    function test_earlyDefault_rejectedAtBoundary() public {
        uint256 id = _open(borrower, guarantor, P, 3);
        uint64 after_ = k.nextDueAt(id) + k.graceOf(IV);
        vm.warp(after_);
        assertFalse(k.isDefaultable(id));
        vm.expectRevert(abi.encodeWithSelector(Kefalet.NotDefaultable.selector, after_));
        k.reportDefault(id);
        vm.warp(after_ + 1);
        k.reportDefault(id);
    }

    function test_lateButUnreportedPaymentAccepted() public {
        uint256 id = _open(borrower, guarantor, P, 3);
        vm.warp(block.timestamp + 10 * IV);
        uint128 due = k.amountDue(id);
        vm.prank(borrower);
        k.payInstallment{value: due}(id);
        assertEq(k.getLoan(id).paidCount, 1);
    }

    function test_grace() public view {
        assertEq(k.graceOf(60), 10);
        assertEq(k.graceOf(30), 10);
        assertEq(k.graceOf(86400), 8640);
        assertEq(k.graceOf(200), 20);
    }

    // ------------------------------------------------------------ 3. sybil / itibar / prim
    function test_sybil_sameGuarantorOnlyOnce() public {
        _repayAll(borrower, _open(borrower, guarantor, P, 1));
        assertEq(k.profileOf(borrower).rep, 1);

        uint256 id2 = _open(borrower, guarantor, P, 1);
        Kefalet.Loan memory l = k.getLoan(id2);
        vm.prank(borrower);
        vm.expectEmit(true, true, false, true);
        emit Kefalet.LoanRepaid(id2, borrower, l.collateral, 1, false);
        k.repayAll{value: l.totalDue}(id2);
        assertEq(k.profileOf(borrower).rep, 1);
        assertEq(k.profileOf(borrower).repaidCount, 2);

        _repayAll(borrower, _open(borrower, guarantor2, P, 1));
        assertEq(k.profileOf(borrower).rep, 2);
        assertEq(k.profileOf(borrower).uniqueGuarantors, 2);
    }

    function test_repMinPrincipal() public {
        _repayAll(borrower, _open(borrower, guarantor, 0.049 ether, 1));
        assertEq(k.profileOf(borrower).rep, 0);
        assertFalse(k.repCredited(borrower, guarantor));
        _repayAll(borrower, _open(borrower, guarantor, 0.05 ether, 1));
        assertEq(k.profileOf(borrower).rep, 1);
    }

    function test_premiumByRep() public {
        uint16[6] memory expected = [uint16(1000), 800, 600, 400, 200, 200];
        for (uint256 r; r < 6; ++r) {
            assertEq(k.premiumBpsFor(borrower), expected[r]);
            address g = makeAddr(string(abi.encodePacked("g", r)));
            vm.deal(g, 100 ether);
            _repayAll(borrower, _open(borrower, g, 1 ether, 1));
            assertEq(k.profileOf(borrower).rep, int32(int256(r + 1)));
        }
        assertEq(k.premiumBpsFor(borrower), 200);
        (uint16 bps,,, uint128 premium, uint128 totalDue,) = k.quote(borrower, P, 3);
        assertEq(bps, 200);
        assertEq(premium, 0.2 ether);
        assertEq(totalDue, 10.2 ether);
    }

    function test_premiumFixedAtRequest() public {
        uint256 id = _request(borrower, P, 1, IV, address(0)); // rep 0 → %10
        _repayAll(borrower, _open(borrower, guarantor, P, 1)); // rep 1
        _fund(guarantor2, id);
        assertEq(k.getLoan(id).premiumBps, 1000);
    }

    function test_quote() public view {
        (uint16 bps, uint128 col, uint128 fee, uint128 prem, uint128 tot, uint128 inst) =
            k.quote(borrower, 0.5 ether, 3);
        assertEq(bps, 1000);
        assertEq(col, 0.075 ether);
        assertEq(fee, 0.01 ether);
        assertEq(prem, 0.05 ether);
        assertEq(tot, 0.55 ether);
        assertEq(inst, 183333333333333334);
    }

    function test_quote_badParams() public {
        vm.expectRevert(Kefalet.BadParams.selector);
        k.quote(borrower, P, 0);
        vm.expectRevert(Kefalet.BadParams.selector);
        k.quote(borrower, 0.001 ether, 3);
    }

    // ------------------------------------------------------------ 4. doğrulamalar
    function test_wrongValue_request() public {
        vm.prank(borrower);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongValue.selector, 1.5 ether, 1.4 ether));
        k.requestLoan{value: 1.4 ether}(P, 3, IV, address(0));
        vm.prank(borrower);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongValue.selector, 1.5 ether, 1.6 ether));
        k.requestLoan{value: 1.6 ether}(P, 3, IV, address(0));
    }

    function test_wrongValue_fundAndPay() public {
        uint256 id = _request(borrower, P, 3, IV, address(0));
        vm.prank(guarantor);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongValue.selector, P, P - 1));
        k.fundLoan{value: P - 1}(id);
        _fund(guarantor, id);
        uint128 due = k.amountDue(id);
        vm.prank(borrower);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongValue.selector, due, due + 1));
        k.payInstallment{value: due + 1}(id);
    }

    function test_badParams_request() public {
        vm.startPrank(borrower);
        vm.expectRevert(Kefalet.BadParams.selector);
        k.requestLoan{value: 0}(P, 0, IV, address(0));
        vm.expectRevert(Kefalet.BadParams.selector);
        k.requestLoan{value: 0}(P, 13, IV, address(0));
        vm.expectRevert(Kefalet.BadParams.selector);
        k.requestLoan{value: 0}(P, 3, 29, address(0));
        vm.expectRevert(Kefalet.BadParams.selector);
        k.requestLoan{value: 0}(P, 3, 366 days, address(0));
        vm.expectRevert(Kefalet.BadParams.selector);
        k.requestLoan{value: 0}(101 ether, 3, IV, address(0));
        vm.stopPrank();
    }

    function test_selfGuarantee() public {
        vm.prank(borrower);
        vm.expectRevert(Kefalet.SelfGuarantee.selector);
        k.requestLoan{value: 1.5 ether}(P, 3, IV, borrower);
        uint256 id = _request(borrower, P, 3, IV, address(0));
        vm.prank(borrower);
        vm.expectRevert(Kefalet.SelfGuarantee.selector);
        k.fundLoan{value: P}(id);
    }

    function test_notDesignated() public {
        uint256 id = _request(borrower, P, 3, IV, guarantor);
        vm.prank(guarantor2);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.NotDesignated.selector, guarantor));
        k.fundLoan{value: P}(id);
        _fund(guarantor, id);
        assertEq(k.getLoan(id).guarantor, guarantor);
    }

    function test_tooManyOpenLoans_andCounterDrops() public {
        uint256 a = _request(borrower, 1 ether, 1, IV, address(0));
        uint256 b = _request(borrower, 1 ether, 1, IV, address(0));
        uint256 c = _request(borrower, 1 ether, 1, IV, address(0));
        vm.prank(borrower);
        vm.expectRevert(Kefalet.TooManyOpenLoans.selector);
        k.requestLoan{value: 0.15 ether}(1 ether, 1, IV, address(0));

        // iptal → düşer
        vm.prank(borrower);
        k.cancelRequest(a);
        assertEq(k.profileOf(borrower).openLoans, 2);
        uint256 d = _request(borrower, 1 ether, 1, IV, address(0));
        // Repaid → düşer
        _fund(guarantor, b);
        _repayAll(borrower, b);
        assertEq(k.profileOf(borrower).openLoans, 2);
        // Defaulted → düşer
        _fund(guarantor, c);
        vm.warp(block.timestamp + IV + 11);
        k.reportDefault(c);
        assertEq(k.profileOf(borrower).openLoans, 1);
        d;
        _assertInvariant();
    }

    function test_wrongStatus() public {
        uint256 id = _request(borrower, P, 3, IV, address(0));
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongStatus.selector, Kefalet.Status.Requested));
        k.payInstallment{value: 0}(id);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongStatus.selector, Kefalet.Status.Requested));
        k.reportDefault(id);
        _fund(guarantor, id);
        vm.prank(guarantor2);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongStatus.selector, Kefalet.Status.Active));
        k.fundLoan{value: P}(id);
        vm.prank(borrower);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongStatus.selector, Kefalet.Status.Active));
        k.cancelRequest(id);
    }

    function test_cancel_refund() public {
        uint256 b0 = borrower.balance;
        uint256 id = _request(borrower, P, 3, IV, address(0));
        vm.prank(stranger);
        vm.expectRevert(Kefalet.NotBorrower.selector);
        k.cancelRequest(id);
        vm.prank(borrower);
        k.cancelRequest(id);
        assertEq(borrower.balance, b0);
        assertEq(uint8(k.getLoan(id).status), uint8(Kefalet.Status.Cancelled));
        vm.prank(guarantor);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongStatus.selector, Kefalet.Status.Cancelled));
        k.fundLoan{value: P}(id);
        _assertInvariant();
    }

    function test_withdrawFees_onlyTreasury() public {
        _open(borrower, guarantor, P, 1);
        vm.prank(stranger);
        vm.expectRevert(Kefalet.NotTreasury.selector);
        k.withdrawFees();
        vm.prank(treasury);
        k.withdrawFees();
        assertEq(k.feesAccrued(), 0);
        vm.prank(treasury);
        vm.expectRevert(Kefalet.NothingToWithdraw.selector);
        k.withdrawFees();
    }

    function test_constructor_zeroTreasury() public {
        vm.expectRevert(Kefalet.BadParams.selector);
        new Kefalet(address(0));
    }

    function test_unknownLoan() public {
        vm.expectRevert(Kefalet.UnknownLoan.selector);
        k.getLoan(0);
        vm.expectRevert(Kefalet.UnknownLoan.selector);
        k.fundLoan{value: 0}(5);
        vm.expectRevert(Kefalet.UnknownLoan.selector);
        k.amountDue(0);
    }

    function test_withdraw_nothing() public {
        vm.prank(stranger);
        vm.expectRevert(Kefalet.NothingToWithdraw.selector);
        k.withdraw();
    }

    function test_getLoans_paging_and_lists() public {
        assertEq(k.getLoans(0, 10).length, 0);
        for (uint256 i; i < 3; ++i) {
            _request(borrower, 1 ether, 1, IV, address(0));
        }
        _request(stranger, 1 ether, 1, IV, address(0));
        assertEq(k.loanCount(), 4);
        assertEq(k.getLoans(0, 100).length, 4);
        assertEq(k.getLoans(2, 10).length, 2);
        assertEq(k.getLoans(4, 10).length, 0);
        assertEq(k.getLoans(1, 2)[1].borrower, borrower);
        assertEq(k.loansOfBorrower(borrower).length, 3);
        _fund(guarantor, 3);
        assertEq(k.loansOfGuarantor(guarantor)[0], 3);
    }

    // ------------------------------------------------------------ 5. reddeden / gaz yakan alıcı
    function test_refusingGuarantor_pendingThenWithdraw() public {
        Receiver r = new Receiver(k);
        actors.push(address(r));
        vm.deal(address(r), 100 ether);
        uint256 id = _request(borrower, P, 2, IV, address(0));
        r.fund{value: P}(id);

        r.setMode(1);
        uint128 due = k.amountDue(id);
        vm.prank(borrower);
        k.payInstallment{value: due}(id); // borçlunun ödemesi geçer
        assertEq(k.pending(address(r)), due);
        _assertInvariant();

        r.setMode(2); // gaz yakan
        due = k.amountDue(id);
        vm.prank(borrower);
        k.payInstallment{value: due}(id);
        assertEq(uint8(k.getLoan(id).status), uint8(Kefalet.Status.Repaid));
        assertEq(k.pending(address(r)), 11 ether);
        _assertInvariant();

        vm.expectRevert(Kefalet.TransferFailed.selector);
        r.withdraw();

        r.setMode(0);
        uint256 r0 = address(r).balance;
        r.withdraw();
        assertEq(address(r).balance - r0, 11 ether);
        assertEq(k.pending(address(r)), 0);
        _assertInvariant();
    }

    function test_refusingBorrower_collateralPending() public {
        Receiver r = new Receiver(k);
        actors.push(address(r));
        vm.deal(address(r), 100 ether);
        uint256 id = r.request{value: 0.15 ether}(1 ether, 1, IV);
        r.setMode(1);
        _fund(guarantor, id); // disbursement pending
        assertEq(k.pending(address(r)), 0.98 ether);
        _repayAll(stranger, id); // teminat da pending
        assertEq(k.pending(address(r)), 0.98 ether + 0.15 ether);
        assertEq(k.profileOf(address(r)).rep, 1);
        _assertInvariant();
    }

    // ------------------------------------------------------------ 6. reentrancy + fuzz
    function test_reentrancy_blocked() public {
        Reenterer a = new Reenterer(k);
        actors.push(address(a));
        vm.deal(address(a), 10 ether);
        uint256 id = a.request{value: 0.15 ether}(1 ether, 1, IV);
        _request(borrower, 1 ether, 1, IV, address(0));
        _fund(guarantor, id); // receive → cancelRequest → Reentrancy → push başarısız → pending
        assertEq(k.pending(address(a)), 0.98 ether);
        assertEq(uint8(k.getLoan(id).status), uint8(Kefalet.Status.Active));
        _assertInvariant();
        // receive revert'ünde reentered de geri alındı; withdraw sırasında da yeniden giriş engellenir
        vm.expectRevert(Kefalet.TransferFailed.selector);
        a.withdraw();
        assertEq(k.pending(address(a)), 0.98 ether);
        _assertInvariant();
    }

    function testFuzz_installmentsSumToTotalDue(uint128 p, uint8 n) public {
        p = uint128(bound(p, k.MIN_PRINCIPAL(), k.MAX_PRINCIPAL()));
        n = uint8(bound(n, 1, 12));
        vm.deal(borrower, 1000 ether);
        vm.deal(guarantor, 1000 ether);
        uint256 id = _open(borrower, guarantor, p, n);
        uint256 sum;
        for (uint8 i; i < n; ++i) {
            uint128 due = k.amountDue(id);
            sum += due;
            vm.prank(borrower);
            k.payInstallment{value: due}(id);
        }
        Kefalet.Loan memory l = k.getLoan(id);
        assertEq(sum, l.totalDue);
        assertEq(uint8(l.status), uint8(Kefalet.Status.Repaid));
        _assertInvariant();
    }

    /// Rastgele işlem dizisi; her adımda para korunumu değişmezi.
    function testFuzz_balanceInvariant(uint256 seed) public {
        address[3] memory bs = [borrower, stranger, guarantor2];
        for (uint256 step; step < 24; ++step) {
            seed = uint256(keccak256(abi.encode(seed, step)));
            uint256 action = seed % 6;
            uint256 n = k.loanCount();
            if (action == 0 || n == 0) {
                address b = bs[(seed >> 8) % 3];
                if (k.profileOf(b).openLoans < 3) {
                    uint128 p = uint128(bound(seed >> 16, 0.01 ether, 5 ether));
                    _request(b, p, uint8(1 + (seed >> 80) % 4), IV, address(0));
                }
                continue;
            }
            uint256 id = (seed >> 24) % n;
            Kefalet.Loan memory l = k.getLoan(id);
            if (action == 1 && l.status == Kefalet.Status.Requested) {
                _fund(guarantor, id);
            } else if (action == 2 && l.status == Kefalet.Status.Active) {
                uint128 due = k.amountDue(id);
                vm.prank(stranger);
                k.payInstallment{value: due}(id);
            } else if (action == 3 && l.status == Kefalet.Status.Active) {
                _repayAll(l.borrower, id);
            } else if (action == 4 && l.status == Kefalet.Status.Requested) {
                vm.prank(l.borrower);
                k.cancelRequest(id);
            } else if (action == 5) {
                vm.warp(block.timestamp + 40);
                if (k.isDefaultable(id)) k.reportDefault(id);
            }
            _assertInvariant();
        }
        if (k.feesAccrued() > 0) {
            vm.prank(treasury);
            k.withdrawFees();
        }
        _assertInvariant();
    }

    // ------------------------------------------------------------ denetim: ters testler
    function test_audit_noPayOrFundAfterTerminal() public {
        uint256 id = _open(borrower, guarantor, 1 ether, 2);
        vm.warp(block.timestamp + 10_000);
        vm.prank(stranger);
        k.reportDefault(id);
        vm.prank(borrower);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongStatus.selector, Kefalet.Status.Defaulted));
        k.payInstallment{value: 0.55 ether}(id);
        vm.prank(borrower);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongStatus.selector, Kefalet.Status.Defaulted));
        k.repayAll{value: 1.1 ether}(id);
        vm.prank(stranger);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongStatus.selector, Kefalet.Status.Defaulted));
        k.reportDefault(id);
        uint256 c = _request(borrower, 1 ether, 1, IV, address(0));
        vm.prank(borrower);
        k.cancelRequest(c);
        vm.prank(guarantor);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongStatus.selector, Kefalet.Status.Cancelled));
        k.fundLoan{value: 1 ether}(c);
        vm.prank(borrower);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongStatus.selector, Kefalet.Status.Cancelled));
        k.cancelRequest(c);
        _assertInvariant();
    }

    function test_audit_doubleFundRace() public {
        uint256 id = _request(borrower, 1 ether, 1, IV, address(0));
        _fund(guarantor, id);
        vm.prank(guarantor2);
        vm.expectRevert(abi.encodeWithSelector(Kefalet.WrongStatus.selector, Kefalet.Status.Active));
        k.fundLoan{value: 1 ether}(id);
        assertEq(k.getLoan(id).guarantor, guarantor);
        _assertInvariant();
    }

    function test_audit_gasBurnerGuarantorCannotBlockRepayOrDefault() public {
        Receiver r = new Receiver(k);
        actors.push(address(r));
        vm.deal(address(r), 10 ether);
        r.setMode(2);
        uint256 id = _request(borrower, 1 ether, 2, IV, address(0));
        r.fund{value: 1 ether}(id);
        // taksit: kefil gaz yakıyor, yine de ödeme geçmeli, tutar pending'e düşmeli
        vm.prank(stranger);
        k.payInstallment{value: 0.55 ether}(id);
        assertEq(k.pending(address(r)), 0.55 ether);
        _assertInvariant();
        vm.prank(stranger);
        k.repayAll{value: 0.55 ether}(id);
        assertEq(k.pending(address(r)), 1.1 ether);
        assertEq(uint8(k.getLoan(id).status), uint8(Kefalet.Status.Repaid));
        _assertInvariant();
        r.setMode(0);
        r.withdraw();
        assertEq(k.pending(address(r)), 0);
        _assertInvariant();
    }

    function test_audit_defaultWithGasBurnerGuarantor() public {
        Receiver r = new Receiver(k);
        actors.push(address(r));
        vm.deal(address(r), 10 ether);
        r.setMode(2);
        uint256 id = _request(borrower, 1 ether, 1, IV, address(0));
        r.fund{value: 1 ether}(id);
        vm.warp(block.timestamp + 10_000);
        vm.prank(stranger);
        k.reportDefault(id);
        assertEq(k.pending(address(r)), 0.1425 ether);
        assertEq(k.profileOf(borrower).openLoans, 0);
        _assertInvariant();
    }
}
