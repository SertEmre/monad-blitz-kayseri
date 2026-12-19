// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {Ping} from "../src/Ping.sol";

contract Deploy is Script {
    function run() external returns (Ping ping) {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(pk);
        ping = new Ping();
        vm.stopBroadcast();
        console.log("Ping deployed at:", address(ping));
    }
}
