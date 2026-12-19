// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {Ping} from "../src/Ping.sol";

contract PingTest is Test {
    event Pinged(address indexed who, uint256 count);

    Ping ping;

    function setUp() public {
        ping = new Ping();
    }

    function test_PingIncrements() public {
        ping.ping();
        ping.ping();
        assertEq(ping.count(), 2);
    }

    function test_PingEmitsEvent() public {
        vm.expectEmit(true, false, false, true);
        emit Pinged(address(this), 1);
        ping.ping();
    }

    function testFuzz_CountMatchesCalls(uint8 n) public {
        for (uint256 i; i < n; i++) ping.ping();
        assertEq(ping.count(), n);
    }
}
