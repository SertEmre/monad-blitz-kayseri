// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Kefalet — zincir üstü sosyal mikro kredi ve itibar
/// @notice Borçlu %15 teminat koyar, kefil (parayı veren yakın) anaparayı verir,
///         taksitler kefile akar; düzgün ödeyenin itibarı artar, primi düşer.
///         Temerrütte teminat kefile (%95) ve bildirene (%5) geçer.
contract Kefalet {
    // ---------------------------------------------------------------- sabitler
    uint16 public constant COLLATERAL_BPS = 1500;
    uint16 public constant FEE_BPS = 200;
    uint16 public constant BOUNTY_BPS = 500;
    uint16 public constant PREMIUM_MAX_BPS = 1000;
    uint16 public constant PREMIUM_MIN_BPS = 200;
    uint16 public constant PREMIUM_STEP_BPS = 200;
    uint128 public constant MIN_PRINCIPAL = 0.01 ether;
    uint128 public constant MAX_PRINCIPAL = 100 ether;
    uint8 public constant MIN_INSTALLMENTS = 1;
    uint8 public constant MAX_INSTALLMENTS = 12;
    uint64 public constant MIN_INTERVAL = 30;
    uint64 public constant MAX_INTERVAL = 365 days;
    uint64 public constant MIN_GRACE = 10;
    uint128 public constant REP_MIN_PRINCIPAL = 0.05 ether;
    uint32 public constant MAX_OPEN_LOANS = 3;
    uint256 public constant PUSH_GAS = 50_000;
    uint256 public constant MAX_PAGE = 50;
    uint256 private constant BPS = 10_000;

    address public immutable treasury;

    // ---------------------------------------------------------------- tipler (SIRA DONMUŞ)
    enum Status {
        None,
        Requested,
        Active,
        Repaid,
        Defaulted,
        Cancelled
    }

    struct Loan {
        address borrower;
        address guarantor;
        address designated;
        uint128 principal;
        uint128 collateral;
        uint128 premium;
        uint128 totalDue;
        uint128 repaid;
        uint64 interval;
        uint64 createdAt;
        uint64 fundedAt;
        uint16 premiumBps;
        uint8 installments;
        uint8 paidCount;
        Status status;
    }

    struct Profile {
        int32 rep;
        uint32 repaidCount;
        uint32 defaultedCount;
        uint32 guaranteedCount;
        uint32 uniqueGuarantors;
        uint32 openLoans;
        uint128 borrowedTotal;
    }

    // ---------------------------------------------------------------- storage
    Loan[] internal loans;
    mapping(address => Profile) internal profiles;
    mapping(address => uint256[]) internal borrowerLoans;
    mapping(address => uint256[]) internal guarantorLoans;
    mapping(address => mapping(address => bool)) public repCredited; // borrower => guarantor
    mapping(address => uint256) public pending;
    uint256 public feesAccrued;

    uint256 private _lock = 1;

    // ---------------------------------------------------------------- event'ler
    event LoanRequested(
        uint256 indexed id,
        address indexed borrower,
        address indexed designated,
        uint128 principal,
        uint128 collateral,
        uint16 premiumBps,
        uint8 installments,
        uint64 interval
    );
    event LoanFunded(uint256 indexed id, address indexed guarantor, uint128 disbursed, uint128 fee, uint64 firstDueAt);
    event InstallmentPaid(
        uint256 indexed id, address indexed payer, uint8 paidCount, uint128 amount, uint128 remaining, uint64 nextDueAt
    );
    event LoanRepaid(uint256 indexed id, address indexed borrower, uint128 collateralReturned, int32 newRep, bool repGained);
    event DefaultReported(
        uint256 indexed id, address indexed reporter, uint128 bounty, uint128 toGuarantor, uint128 outstanding, int32 newRep
    );
    event LoanCancelled(uint256 indexed id);
    event PaymentDeferred(address indexed to, uint256 amount);
    event Withdrawn(address indexed to, uint256 amount);

    // ---------------------------------------------------------------- hatalar
    error WrongValue(uint256 expected, uint256 got);
    error BadParams();
    error WrongStatus(Status current);
    error NotBorrower();
    error NotTreasury();
    error SelfGuarantee();
    error NotDesignated(address designated);
    error NotDefaultable(uint64 defaultableAfter);
    error TooManyOpenLoans();
    error NothingToWithdraw();
    error TransferFailed();
    error Reentrancy();
    error UnknownLoan();

    modifier nonReentrant() {
        if (_lock != 1) revert Reentrancy();
        _lock = 2;
        _;
        _lock = 1;
    }

    constructor(address treasury_) {
        if (treasury_ == address(0)) revert BadParams();
        treasury = treasury_;
    }

    // ================================================================ yazma

    function requestLoan(uint128 principal, uint8 installments, uint64 interval, address designated)
        external
        payable
        nonReentrant
        returns (uint256 id)
    {
        _checkParams(principal, installments);
        if (interval < MIN_INTERVAL || interval > MAX_INTERVAL) revert BadParams();
        if (designated == msg.sender) revert SelfGuarantee();
        Profile storage p = profiles[msg.sender];
        if (p.openLoans >= MAX_OPEN_LOANS) revert TooManyOpenLoans();
        uint128 collateral = collateralFor(principal);
        if (msg.value != collateral) revert WrongValue(collateral, msg.value);

        uint16 bps = premiumBpsFor(msg.sender);
        uint128 premium = uint128((uint256(principal) * bps) / BPS);

        id = loans.length;
        loans.push(
            Loan({
                borrower: msg.sender,
                guarantor: address(0),
                designated: designated,
                principal: principal,
                collateral: collateral,
                premium: premium,
                totalDue: principal + premium,
                repaid: 0,
                interval: interval,
                createdAt: uint64(block.timestamp),
                fundedAt: 0,
                premiumBps: bps,
                installments: installments,
                paidCount: 0,
                status: Status.Requested
            })
        );
        borrowerLoans[msg.sender].push(id);
        p.openLoans += 1;

        emit LoanRequested(id, msg.sender, designated, principal, collateral, bps, installments, interval);
    }

    function cancelRequest(uint256 id) external nonReentrant {
        Loan storage l = _loan(id);
        if (l.status != Status.Requested) revert WrongStatus(l.status);
        if (msg.sender != l.borrower) revert NotBorrower();

        l.status = Status.Cancelled;
        profiles[l.borrower].openLoans -= 1;
        emit LoanCancelled(id);

        _push(l.borrower, l.collateral);
    }

    function fundLoan(uint256 id) external payable nonReentrant {
        Loan storage l = _loan(id);
        if (l.status != Status.Requested) revert WrongStatus(l.status);
        if (msg.sender == l.borrower) revert SelfGuarantee();
        if (l.designated != address(0) && msg.sender != l.designated) revert NotDesignated(l.designated);
        if (msg.value != l.principal) revert WrongValue(l.principal, msg.value);

        uint128 fee = uint128((uint256(l.principal) * FEE_BPS) / BPS);
        uint128 disbursed = l.principal - fee;

        l.guarantor = msg.sender;
        l.fundedAt = uint64(block.timestamp);
        l.status = Status.Active;
        guarantorLoans[msg.sender].push(id);
        profiles[msg.sender].guaranteedCount += 1;
        profiles[l.borrower].borrowedTotal += l.principal;
        feesAccrued += fee;

        emit LoanFunded(id, msg.sender, disbursed, fee, l.fundedAt + l.interval);

        _push(l.borrower, disbursed);
    }

    function payInstallment(uint256 id) external payable nonReentrant {
        Loan storage l = _loan(id);
        if (l.status != Status.Active) revert WrongStatus(l.status);
        uint128 amount = amountDue(id);
        if (msg.value != amount) revert WrongValue(amount, msg.value);

        l.repaid += amount;
        l.paidCount += 1;
        bool done = l.paidCount == l.installments;
        if (done) l.status = Status.Repaid;

        emit InstallmentPaid(id, msg.sender, l.paidCount, amount, l.totalDue - l.repaid, nextDueAt(id));
        if (done) _settleRepaid(id, l);

        _push(l.guarantor, amount);
        if (done) _push(l.borrower, l.collateral);
    }

    function repayAll(uint256 id) external payable nonReentrant {
        Loan storage l = _loan(id);
        if (l.status != Status.Active) revert WrongStatus(l.status);
        uint128 amount = l.totalDue - l.repaid;
        if (msg.value != amount) revert WrongValue(amount, msg.value);

        l.repaid = l.totalDue;
        l.paidCount = l.installments;
        l.status = Status.Repaid;

        emit InstallmentPaid(id, msg.sender, l.installments, amount, 0, 0);
        _settleRepaid(id, l);

        _push(l.guarantor, amount);
        _push(l.borrower, l.collateral);
    }

    function reportDefault(uint256 id) external nonReentrant {
        Loan storage l = _loan(id);
        if (l.status != Status.Active) revert WrongStatus(l.status);
        uint64 after_ = nextDueAt(id) + graceOf(l.interval);
        if (block.timestamp <= after_) revert NotDefaultable(after_);

        l.status = Status.Defaulted;
        Profile storage p = profiles[l.borrower];
        p.rep -= 2;
        p.defaultedCount += 1;
        p.openLoans -= 1;

        uint128 bounty = uint128((uint256(l.collateral) * BOUNTY_BPS) / BPS);
        uint128 toGuarantor = l.collateral - bounty;
        emit DefaultReported(id, msg.sender, bounty, toGuarantor, l.totalDue - l.repaid, p.rep);

        _push(msg.sender, bounty);
        _push(l.guarantor, toGuarantor);
    }

    function withdraw() external nonReentrant {
        uint256 amount = pending[msg.sender];
        if (amount == 0) revert NothingToWithdraw();
        pending[msg.sender] = 0;
        emit Withdrawn(msg.sender, amount);
        (bool ok,) = msg.sender.call{value: amount}("");
        if (!ok) revert TransferFailed();
    }

    function withdrawFees() external nonReentrant {
        if (msg.sender != treasury) revert NotTreasury();
        uint256 amount = feesAccrued;
        if (amount == 0) revert NothingToWithdraw();
        feesAccrued = 0;
        emit Withdrawn(msg.sender, amount);
        (bool ok,) = msg.sender.call{value: amount}("");
        if (!ok) revert TransferFailed();
    }

    // ================================================================ okuma

    function quote(address borrower, uint128 principal, uint8 installments)
        external
        view
        returns (
            uint16 premiumBps,
            uint128 collateral,
            uint128 fee,
            uint128 premium,
            uint128 totalDue,
            uint128 installmentAmount
        )
    {
        _checkParams(principal, installments);
        premiumBps = premiumBpsFor(borrower);
        collateral = collateralFor(principal);
        fee = uint128((uint256(principal) * FEE_BPS) / BPS);
        premium = uint128((uint256(principal) * premiumBps) / BPS);
        totalDue = principal + premium;
        installmentAmount = _ceilDiv(totalDue, installments);
    }

    function premiumBpsFor(address borrower) public view returns (uint16) {
        int32 rep = profiles[borrower].rep;
        if (rep <= 0) return PREMIUM_MAX_BPS;
        uint256 cut = uint256(uint32(rep)) * PREMIUM_STEP_BPS;
        if (cut >= PREMIUM_MAX_BPS - PREMIUM_MIN_BPS) return PREMIUM_MIN_BPS;
        return uint16(PREMIUM_MAX_BPS - cut);
    }

    function collateralFor(uint128 principal) public pure returns (uint128) {
        return uint128((uint256(principal) * COLLATERAL_BPS) / BPS);
    }

    function graceOf(uint64 interval) public pure returns (uint64) {
        uint64 g = interval / 10;
        return g > MIN_GRACE ? g : MIN_GRACE;
    }

    function getLoan(uint256 id) external view returns (Loan memory) {
        return _loan(id);
    }

    function getLoans(uint256 fromId, uint256 count) external view returns (Loan[] memory out) {
        uint256 len = loans.length;
        if (count > MAX_PAGE) count = MAX_PAGE;
        if (fromId >= len) return new Loan[](0);
        if (count > len - fromId) count = len - fromId;
        out = new Loan[](count);
        for (uint256 i; i < count; ++i) {
            out[i] = loans[fromId + i];
        }
    }

    function loanCount() external view returns (uint256) {
        return loans.length;
    }

    function amountDue(uint256 id) public view returns (uint128) {
        Loan storage l = _loan(id);
        if (l.status != Status.Active) return 0;
        if (l.paidCount == l.installments - 1) return l.totalDue - l.repaid;
        return _ceilDiv(l.totalDue, l.installments);
    }

    function nextDueAt(uint256 id) public view returns (uint64) {
        Loan storage l = _loan(id);
        if (l.status != Status.Active) return 0;
        return l.fundedAt + uint64(l.paidCount + 1) * l.interval;
    }

    function isDefaultable(uint256 id) external view returns (bool) {
        Loan storage l = _loan(id);
        if (l.status != Status.Active) return false;
        return block.timestamp > nextDueAt(id) + graceOf(l.interval);
    }

    function profileOf(address user) external view returns (Profile memory) {
        return profiles[user];
    }

    function loansOfBorrower(address user) external view returns (uint256[] memory) {
        return borrowerLoans[user];
    }

    function loansOfGuarantor(address user) external view returns (uint256[] memory) {
        return guarantorLoans[user];
    }

    // ================================================================ iç

    function _loan(uint256 id) internal view returns (Loan storage) {
        if (id >= loans.length) revert UnknownLoan();
        return loans[id];
    }

    function _checkParams(uint128 principal, uint8 installments) internal pure {
        if (principal < MIN_PRINCIPAL || principal > MAX_PRINCIPAL) revert BadParams();
        if (installments < MIN_INSTALLMENTS || installments > MAX_INSTALLMENTS) revert BadParams();
    }

    /// @dev Durum zaten Repaid'e çekilmiş olmalı. Yalnız state + event; teminat iadesini çağıran push eder.
    function _settleRepaid(uint256 id, Loan storage l) internal {
        Profile storage p = profiles[l.borrower];
        p.openLoans -= 1;
        p.repaidCount += 1;
        bool gained;
        if (l.principal >= REP_MIN_PRINCIPAL && !repCredited[l.borrower][l.guarantor]) {
            repCredited[l.borrower][l.guarantor] = true;
            p.rep += 1;
            p.uniqueGuarantors += 1;
            gained = true;
        }
        emit LoanRepaid(id, l.borrower, l.collateral, p.rep, gained);
    }

    /// @dev Gas sınırlı push; alıcı reddederse tutar pending'e yazılır (withdraw ile çekilir).
    function _push(address to, uint256 amount) internal {
        if (amount == 0) return;
        (bool ok,) = to.call{value: amount, gas: PUSH_GAS}("");
        if (!ok) {
            pending[to] += amount;
            emit PaymentDeferred(to, amount);
        }
    }

    function _ceilDiv(uint128 a, uint8 b) internal pure returns (uint128) {
        return uint128((uint256(a) + b - 1) / b);
    }
}
