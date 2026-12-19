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
  },
  "Kefalet": {
    "address": "0xa3f50a261e836b8572833429469203c4fcd00bc9",
    "abi": [
      {
        "type": "constructor",
        "inputs": [
          {
            "name": "treasury_",
            "type": "address",
            "internalType": "address"
          }
        ],
        "stateMutability": "nonpayable"
      },
      {
        "type": "function",
        "name": "BOUNTY_BPS",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "uint16",
            "internalType": "uint16"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "COLLATERAL_BPS",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "uint16",
            "internalType": "uint16"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "FEE_BPS",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "uint16",
            "internalType": "uint16"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "MAX_INSTALLMENTS",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "uint8",
            "internalType": "uint8"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "MAX_INTERVAL",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "uint64",
            "internalType": "uint64"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "MAX_OPEN_LOANS",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "uint32",
            "internalType": "uint32"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "MAX_PAGE",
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
        "name": "MAX_PRINCIPAL",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "uint128",
            "internalType": "uint128"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "MIN_GRACE",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "uint64",
            "internalType": "uint64"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "MIN_INSTALLMENTS",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "uint8",
            "internalType": "uint8"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "MIN_INTERVAL",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "uint64",
            "internalType": "uint64"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "MIN_PRINCIPAL",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "uint128",
            "internalType": "uint128"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "PREMIUM_MAX_BPS",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "uint16",
            "internalType": "uint16"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "PREMIUM_MIN_BPS",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "uint16",
            "internalType": "uint16"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "PREMIUM_STEP_BPS",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "uint16",
            "internalType": "uint16"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "PUSH_GAS",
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
        "name": "REP_MIN_PRINCIPAL",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "uint128",
            "internalType": "uint128"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "amountDue",
        "inputs": [
          {
            "name": "id",
            "type": "uint256",
            "internalType": "uint256"
          }
        ],
        "outputs": [
          {
            "name": "",
            "type": "uint128",
            "internalType": "uint128"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "cancelRequest",
        "inputs": [
          {
            "name": "id",
            "type": "uint256",
            "internalType": "uint256"
          }
        ],
        "outputs": [],
        "stateMutability": "nonpayable"
      },
      {
        "type": "function",
        "name": "collateralFor",
        "inputs": [
          {
            "name": "principal",
            "type": "uint128",
            "internalType": "uint128"
          }
        ],
        "outputs": [
          {
            "name": "",
            "type": "uint128",
            "internalType": "uint128"
          }
        ],
        "stateMutability": "pure"
      },
      {
        "type": "function",
        "name": "feesAccrued",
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
        "name": "fundLoan",
        "inputs": [
          {
            "name": "id",
            "type": "uint256",
            "internalType": "uint256"
          }
        ],
        "outputs": [],
        "stateMutability": "payable"
      },
      {
        "type": "function",
        "name": "getLoan",
        "inputs": [
          {
            "name": "id",
            "type": "uint256",
            "internalType": "uint256"
          }
        ],
        "outputs": [
          {
            "name": "",
            "type": "tuple",
            "internalType": "struct Kefalet.Loan",
            "components": [
              {
                "name": "borrower",
                "type": "address",
                "internalType": "address"
              },
              {
                "name": "guarantor",
                "type": "address",
                "internalType": "address"
              },
              {
                "name": "designated",
                "type": "address",
                "internalType": "address"
              },
              {
                "name": "principal",
                "type": "uint128",
                "internalType": "uint128"
              },
              {
                "name": "collateral",
                "type": "uint128",
                "internalType": "uint128"
              },
              {
                "name": "premium",
                "type": "uint128",
                "internalType": "uint128"
              },
              {
                "name": "totalDue",
                "type": "uint128",
                "internalType": "uint128"
              },
              {
                "name": "repaid",
                "type": "uint128",
                "internalType": "uint128"
              },
              {
                "name": "interval",
                "type": "uint64",
                "internalType": "uint64"
              },
              {
                "name": "createdAt",
                "type": "uint64",
                "internalType": "uint64"
              },
              {
                "name": "fundedAt",
                "type": "uint64",
                "internalType": "uint64"
              },
              {
                "name": "premiumBps",
                "type": "uint16",
                "internalType": "uint16"
              },
              {
                "name": "installments",
                "type": "uint8",
                "internalType": "uint8"
              },
              {
                "name": "paidCount",
                "type": "uint8",
                "internalType": "uint8"
              },
              {
                "name": "status",
                "type": "uint8",
                "internalType": "enum Kefalet.Status"
              }
            ]
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "getLoans",
        "inputs": [
          {
            "name": "fromId",
            "type": "uint256",
            "internalType": "uint256"
          },
          {
            "name": "count",
            "type": "uint256",
            "internalType": "uint256"
          }
        ],
        "outputs": [
          {
            "name": "out",
            "type": "tuple[]",
            "internalType": "struct Kefalet.Loan[]",
            "components": [
              {
                "name": "borrower",
                "type": "address",
                "internalType": "address"
              },
              {
                "name": "guarantor",
                "type": "address",
                "internalType": "address"
              },
              {
                "name": "designated",
                "type": "address",
                "internalType": "address"
              },
              {
                "name": "principal",
                "type": "uint128",
                "internalType": "uint128"
              },
              {
                "name": "collateral",
                "type": "uint128",
                "internalType": "uint128"
              },
              {
                "name": "premium",
                "type": "uint128",
                "internalType": "uint128"
              },
              {
                "name": "totalDue",
                "type": "uint128",
                "internalType": "uint128"
              },
              {
                "name": "repaid",
                "type": "uint128",
                "internalType": "uint128"
              },
              {
                "name": "interval",
                "type": "uint64",
                "internalType": "uint64"
              },
              {
                "name": "createdAt",
                "type": "uint64",
                "internalType": "uint64"
              },
              {
                "name": "fundedAt",
                "type": "uint64",
                "internalType": "uint64"
              },
              {
                "name": "premiumBps",
                "type": "uint16",
                "internalType": "uint16"
              },
              {
                "name": "installments",
                "type": "uint8",
                "internalType": "uint8"
              },
              {
                "name": "paidCount",
                "type": "uint8",
                "internalType": "uint8"
              },
              {
                "name": "status",
                "type": "uint8",
                "internalType": "enum Kefalet.Status"
              }
            ]
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "graceOf",
        "inputs": [
          {
            "name": "interval",
            "type": "uint64",
            "internalType": "uint64"
          }
        ],
        "outputs": [
          {
            "name": "",
            "type": "uint64",
            "internalType": "uint64"
          }
        ],
        "stateMutability": "pure"
      },
      {
        "type": "function",
        "name": "isDefaultable",
        "inputs": [
          {
            "name": "id",
            "type": "uint256",
            "internalType": "uint256"
          }
        ],
        "outputs": [
          {
            "name": "",
            "type": "bool",
            "internalType": "bool"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "loanCount",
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
        "name": "loansOfBorrower",
        "inputs": [
          {
            "name": "user",
            "type": "address",
            "internalType": "address"
          }
        ],
        "outputs": [
          {
            "name": "",
            "type": "uint256[]",
            "internalType": "uint256[]"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "loansOfGuarantor",
        "inputs": [
          {
            "name": "user",
            "type": "address",
            "internalType": "address"
          }
        ],
        "outputs": [
          {
            "name": "",
            "type": "uint256[]",
            "internalType": "uint256[]"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "nextDueAt",
        "inputs": [
          {
            "name": "id",
            "type": "uint256",
            "internalType": "uint256"
          }
        ],
        "outputs": [
          {
            "name": "",
            "type": "uint64",
            "internalType": "uint64"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "payInstallment",
        "inputs": [
          {
            "name": "id",
            "type": "uint256",
            "internalType": "uint256"
          }
        ],
        "outputs": [],
        "stateMutability": "payable"
      },
      {
        "type": "function",
        "name": "pending",
        "inputs": [
          {
            "name": "",
            "type": "address",
            "internalType": "address"
          }
        ],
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
        "name": "premiumBpsFor",
        "inputs": [
          {
            "name": "borrower",
            "type": "address",
            "internalType": "address"
          }
        ],
        "outputs": [
          {
            "name": "",
            "type": "uint16",
            "internalType": "uint16"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "profileOf",
        "inputs": [
          {
            "name": "user",
            "type": "address",
            "internalType": "address"
          }
        ],
        "outputs": [
          {
            "name": "",
            "type": "tuple",
            "internalType": "struct Kefalet.Profile",
            "components": [
              {
                "name": "rep",
                "type": "int32",
                "internalType": "int32"
              },
              {
                "name": "repaidCount",
                "type": "uint32",
                "internalType": "uint32"
              },
              {
                "name": "defaultedCount",
                "type": "uint32",
                "internalType": "uint32"
              },
              {
                "name": "guaranteedCount",
                "type": "uint32",
                "internalType": "uint32"
              },
              {
                "name": "uniqueGuarantors",
                "type": "uint32",
                "internalType": "uint32"
              },
              {
                "name": "openLoans",
                "type": "uint32",
                "internalType": "uint32"
              },
              {
                "name": "borrowedTotal",
                "type": "uint128",
                "internalType": "uint128"
              }
            ]
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "quote",
        "inputs": [
          {
            "name": "borrower",
            "type": "address",
            "internalType": "address"
          },
          {
            "name": "principal",
            "type": "uint128",
            "internalType": "uint128"
          },
          {
            "name": "installments",
            "type": "uint8",
            "internalType": "uint8"
          }
        ],
        "outputs": [
          {
            "name": "premiumBps",
            "type": "uint16",
            "internalType": "uint16"
          },
          {
            "name": "collateral",
            "type": "uint128",
            "internalType": "uint128"
          },
          {
            "name": "fee",
            "type": "uint128",
            "internalType": "uint128"
          },
          {
            "name": "premium",
            "type": "uint128",
            "internalType": "uint128"
          },
          {
            "name": "totalDue",
            "type": "uint128",
            "internalType": "uint128"
          },
          {
            "name": "installmentAmount",
            "type": "uint128",
            "internalType": "uint128"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "repCredited",
        "inputs": [
          {
            "name": "",
            "type": "address",
            "internalType": "address"
          },
          {
            "name": "",
            "type": "address",
            "internalType": "address"
          }
        ],
        "outputs": [
          {
            "name": "",
            "type": "bool",
            "internalType": "bool"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "repayAll",
        "inputs": [
          {
            "name": "id",
            "type": "uint256",
            "internalType": "uint256"
          }
        ],
        "outputs": [],
        "stateMutability": "payable"
      },
      {
        "type": "function",
        "name": "reportDefault",
        "inputs": [
          {
            "name": "id",
            "type": "uint256",
            "internalType": "uint256"
          }
        ],
        "outputs": [],
        "stateMutability": "nonpayable"
      },
      {
        "type": "function",
        "name": "requestLoan",
        "inputs": [
          {
            "name": "principal",
            "type": "uint128",
            "internalType": "uint128"
          },
          {
            "name": "installments",
            "type": "uint8",
            "internalType": "uint8"
          },
          {
            "name": "interval",
            "type": "uint64",
            "internalType": "uint64"
          },
          {
            "name": "designated",
            "type": "address",
            "internalType": "address"
          }
        ],
        "outputs": [
          {
            "name": "id",
            "type": "uint256",
            "internalType": "uint256"
          }
        ],
        "stateMutability": "payable"
      },
      {
        "type": "function",
        "name": "treasury",
        "inputs": [],
        "outputs": [
          {
            "name": "",
            "type": "address",
            "internalType": "address"
          }
        ],
        "stateMutability": "view"
      },
      {
        "type": "function",
        "name": "withdraw",
        "inputs": [],
        "outputs": [],
        "stateMutability": "nonpayable"
      },
      {
        "type": "function",
        "name": "withdrawFees",
        "inputs": [],
        "outputs": [],
        "stateMutability": "nonpayable"
      },
      {
        "type": "event",
        "name": "DefaultReported",
        "inputs": [
          {
            "name": "id",
            "type": "uint256",
            "indexed": true,
            "internalType": "uint256"
          },
          {
            "name": "reporter",
            "type": "address",
            "indexed": true,
            "internalType": "address"
          },
          {
            "name": "bounty",
            "type": "uint128",
            "indexed": false,
            "internalType": "uint128"
          },
          {
            "name": "toGuarantor",
            "type": "uint128",
            "indexed": false,
            "internalType": "uint128"
          },
          {
            "name": "outstanding",
            "type": "uint128",
            "indexed": false,
            "internalType": "uint128"
          },
          {
            "name": "newRep",
            "type": "int32",
            "indexed": false,
            "internalType": "int32"
          }
        ],
        "anonymous": false
      },
      {
        "type": "event",
        "name": "InstallmentPaid",
        "inputs": [
          {
            "name": "id",
            "type": "uint256",
            "indexed": true,
            "internalType": "uint256"
          },
          {
            "name": "payer",
            "type": "address",
            "indexed": true,
            "internalType": "address"
          },
          {
            "name": "paidCount",
            "type": "uint8",
            "indexed": false,
            "internalType": "uint8"
          },
          {
            "name": "amount",
            "type": "uint128",
            "indexed": false,
            "internalType": "uint128"
          },
          {
            "name": "remaining",
            "type": "uint128",
            "indexed": false,
            "internalType": "uint128"
          },
          {
            "name": "nextDueAt",
            "type": "uint64",
            "indexed": false,
            "internalType": "uint64"
          }
        ],
        "anonymous": false
      },
      {
        "type": "event",
        "name": "LoanCancelled",
        "inputs": [
          {
            "name": "id",
            "type": "uint256",
            "indexed": true,
            "internalType": "uint256"
          }
        ],
        "anonymous": false
      },
      {
        "type": "event",
        "name": "LoanFunded",
        "inputs": [
          {
            "name": "id",
            "type": "uint256",
            "indexed": true,
            "internalType": "uint256"
          },
          {
            "name": "guarantor",
            "type": "address",
            "indexed": true,
            "internalType": "address"
          },
          {
            "name": "disbursed",
            "type": "uint128",
            "indexed": false,
            "internalType": "uint128"
          },
          {
            "name": "fee",
            "type": "uint128",
            "indexed": false,
            "internalType": "uint128"
          },
          {
            "name": "firstDueAt",
            "type": "uint64",
            "indexed": false,
            "internalType": "uint64"
          }
        ],
        "anonymous": false
      },
      {
        "type": "event",
        "name": "LoanRepaid",
        "inputs": [
          {
            "name": "id",
            "type": "uint256",
            "indexed": true,
            "internalType": "uint256"
          },
          {
            "name": "borrower",
            "type": "address",
            "indexed": true,
            "internalType": "address"
          },
          {
            "name": "collateralReturned",
            "type": "uint128",
            "indexed": false,
            "internalType": "uint128"
          },
          {
            "name": "newRep",
            "type": "int32",
            "indexed": false,
            "internalType": "int32"
          },
          {
            "name": "repGained",
            "type": "bool",
            "indexed": false,
            "internalType": "bool"
          }
        ],
        "anonymous": false
      },
      {
        "type": "event",
        "name": "LoanRequested",
        "inputs": [
          {
            "name": "id",
            "type": "uint256",
            "indexed": true,
            "internalType": "uint256"
          },
          {
            "name": "borrower",
            "type": "address",
            "indexed": true,
            "internalType": "address"
          },
          {
            "name": "designated",
            "type": "address",
            "indexed": true,
            "internalType": "address"
          },
          {
            "name": "principal",
            "type": "uint128",
            "indexed": false,
            "internalType": "uint128"
          },
          {
            "name": "collateral",
            "type": "uint128",
            "indexed": false,
            "internalType": "uint128"
          },
          {
            "name": "premiumBps",
            "type": "uint16",
            "indexed": false,
            "internalType": "uint16"
          },
          {
            "name": "installments",
            "type": "uint8",
            "indexed": false,
            "internalType": "uint8"
          },
          {
            "name": "interval",
            "type": "uint64",
            "indexed": false,
            "internalType": "uint64"
          }
        ],
        "anonymous": false
      },
      {
        "type": "event",
        "name": "PaymentDeferred",
        "inputs": [
          {
            "name": "to",
            "type": "address",
            "indexed": true,
            "internalType": "address"
          },
          {
            "name": "amount",
            "type": "uint256",
            "indexed": false,
            "internalType": "uint256"
          }
        ],
        "anonymous": false
      },
      {
        "type": "event",
        "name": "Withdrawn",
        "inputs": [
          {
            "name": "to",
            "type": "address",
            "indexed": true,
            "internalType": "address"
          },
          {
            "name": "amount",
            "type": "uint256",
            "indexed": false,
            "internalType": "uint256"
          }
        ],
        "anonymous": false
      },
      {
        "type": "error",
        "name": "BadParams",
        "inputs": []
      },
      {
        "type": "error",
        "name": "NotBorrower",
        "inputs": []
      },
      {
        "type": "error",
        "name": "NotDefaultable",
        "inputs": [
          {
            "name": "defaultableAfter",
            "type": "uint64",
            "internalType": "uint64"
          }
        ]
      },
      {
        "type": "error",
        "name": "NotDesignated",
        "inputs": [
          {
            "name": "designated",
            "type": "address",
            "internalType": "address"
          }
        ]
      },
      {
        "type": "error",
        "name": "NotTreasury",
        "inputs": []
      },
      {
        "type": "error",
        "name": "NothingToWithdraw",
        "inputs": []
      },
      {
        "type": "error",
        "name": "Reentrancy",
        "inputs": []
      },
      {
        "type": "error",
        "name": "SelfGuarantee",
        "inputs": []
      },
      {
        "type": "error",
        "name": "TooManyOpenLoans",
        "inputs": []
      },
      {
        "type": "error",
        "name": "TransferFailed",
        "inputs": []
      },
      {
        "type": "error",
        "name": "UnknownLoan",
        "inputs": []
      },
      {
        "type": "error",
        "name": "WrongStatus",
        "inputs": [
          {
            "name": "current",
            "type": "uint8",
            "internalType": "enum Kefalet.Status"
          }
        ]
      },
      {
        "type": "error",
        "name": "WrongValue",
        "inputs": [
          {
            "name": "expected",
            "type": "uint256",
            "internalType": "uint256"
          },
          {
            "name": "got",
            "type": "uint256",
            "internalType": "uint256"
          }
        ]
      }
    ]
  }
}/*END*/ as const;
