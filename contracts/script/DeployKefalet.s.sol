// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {Kefalet} from "../src/Kefalet.sol";

/// forge script script/DeployKefalet.s.sol:DeployKefalet --rpc-url <RPC> --broadcast
/// env: PRIVATE_KEY (deployer), TREASURY_ADDRESS (deployer'dan ayrı EOA)
contract DeployKefalet is Script {
    function run() external returns (Kefalet kefalet) {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address treasury = vm.envAddress("TREASURY_ADDRESS");
        require(treasury != address(0), "TREASURY_ADDRESS empty");
        require(treasury != vm.addr(pk), "TREASURY_ADDRESS must differ from deployer");
        vm.startBroadcast(pk);
        kefalet = new Kefalet(treasury);
        vm.stopBroadcast();
        console.log("Kefalet deployed at:", address(kefalet));
        console.log("Treasury:", treasury);
    }
}
