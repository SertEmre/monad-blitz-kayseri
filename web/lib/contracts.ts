// scripts/export-abi.ts tarafından üretildi. Elle düzenleme.
export const contracts = /*JSON*/{
  "Ping": {
    "address": "0x0000000000000000000000000000000000000000",
    "abi": [
      {
        "type": "function",
        "name": "count",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "uint256",
            "internalType": "uint256"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "ping",
        "inputs": [],
        "outputs": [],
        "stateMutability": "nonpayable"
      },
      {
        "type": "event",
        "name": "Pinged",
        "inputs": [
          {
            "name": "who",
            "type": "address",
            "indexed": true,
            "internalType": "address"
          },
          {
            "name": "count",
            "type": "uint256",
            "indexed": false,
            "internalType": "uint256"
          }
        ],
        "anonymous": false
      }
    ]
  }
}/*END*/ as const;
