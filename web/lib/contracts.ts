// scripts/export-abi.ts tarafından üretildi. Elle düzenleme.
export const contracts = /*JSON*/{
  "Ping": {
    "address": "0xe8c83Ff336f02ef5CecC15f27476d23e4c0dB201",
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
