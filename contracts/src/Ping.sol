// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract Ping {
    uint256 public count;

    event Pinged(address indexed who, uint256 count);

    function ping() external {
        count++;
        emit Pinged(msg.sender, count);
    }
}
