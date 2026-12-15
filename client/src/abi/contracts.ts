export const vaultAbi = [
  {
    type: "function",
    name: "deposit",
    stateMutability: "nonpayable",
    inputs: [{name: "commitment", type: "bytes32"}],
    outputs: [
      {name: "depositId", type: "uint256"},
      {name: "tokenId", type: "uint256"},
    ],
  },
  {
    type: "function",
    name: "depositTo",
    stateMutability: "nonpayable",
    inputs: [
      {name: "commitment", type: "bytes32"},
      {name: "token_", type: "address"},
      {name: "amount", type: "uint256"},
      {name: "recipient", type: "address"},
      {name: "noteURI", type: "string"},
    ],
    outputs: [
      {name: "depositId", type: "uint256"},
      {name: "tokenId", type: "uint256"},
    ],
  },
  {
    type: "function",
    name: "redeem",
    stateMutability: "nonpayable",
    inputs: [{name: "depositId", type: "uint256"}],
    outputs: [],
  },
  {
    type: "function",
    name: "denomination",
    stateMutability: "view",
    inputs: [],
    outputs: [{type: "uint256"}],
  },
  {
    type: "function",
    name: "token",
    stateMutability: "view",
    inputs: [],
    outputs: [{type: "address"}],
  },
  {
    type: "function",
    name: "supportedTokens",
    stateMutability: "view",
    inputs: [{name: "token", type: "address"}],
    outputs: [{type: "bool"}],
  },
  {
    type: "function",
    name: "deposits",
    stateMutability: "view",
    inputs: [{name: "depositId", type: "uint256"}],
    outputs: [
      {name: "tokenId", type: "uint256"},
      {name: "commitment", type: "bytes32"},
      {name: "redeemed", type: "bool"},
      {name: "token", type: "address"},
      {name: "amount", type: "uint256"},
    ],
  },
  {
    type: "function",
    name: "nullifierSpent",
    stateMutability: "view",
    inputs: [{name: "nullifier", type: "bytes32"}],
    outputs: [{type: "bool"}],
  },
  {
    type: "event",
    name: "Deposit",
    inputs: [
      {name: "commitment", type: "bytes32", indexed: true},
      {name: "leafIndex", type: "uint32", indexed: true},
      {name: "token", type: "address", indexed: true},
      {name: "amount", type: "uint256", indexed: false},
      {name: "depositId", type: "uint256", indexed: false},
      {name: "tokenId", type: "uint256", indexed: false},
    ],
  },
  {
    type: "event",
    name: "PaymentIssued",
    inputs: [
      {name: "depositId", type: "uint256", indexed: true},
      {name: "tokenId", type: "uint256", indexed: true},
      {name: "recipient", type: "address", indexed: true},
      {name: "depositor", type: "address", indexed: false},
      {name: "noteURI", type: "string", indexed: false},
    ],
  },
] as const;

export const paymentNftAbi = [
  {
    type: "function",
    name: "setRedemptionProof",
    stateMutability: "nonpayable",
    inputs: [
      {name: "tokenId", type: "uint256"},
      {name: "proof", type: "bytes"},
      {name: "root", type: "bytes32"},
      {name: "nullifier", type: "bytes32"},
      {name: "recipientDigest", type: "bytes32"},
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "safeTransferFrom",
    stateMutability: "nonpayable",
    inputs: [
      {name: "from", type: "address"},
      {name: "to", type: "address"},
      {name: "tokenId", type: "uint256"},
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "transferFrom",
    stateMutability: "nonpayable",
    inputs: [
      {name: "from", type: "address"},
      {name: "to", type: "address"},
      {name: "tokenId", type: "uint256"},
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "ownerOf",
    stateMutability: "view",
    inputs: [{name: "tokenId", type: "uint256"}],
    outputs: [{type: "address"}],
  },
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{name: "owner", type: "address"}],
    outputs: [{type: "uint256"}],
  },
  {
    type: "function",
    name: "name",
    stateMutability: "view",
    inputs: [],
    outputs: [{type: "string"}],
  },
  {
    type: "function",
    name: "symbol",
    stateMutability: "view",
    inputs: [],
    outputs: [{type: "string"}],
  },
  {
    type: "function",
    name: "metaOf",
    stateMutability: "view",
    inputs: [{name: "tokenId", type: "uint256"}],
    outputs: [
      {name: "depositId", type: "uint256"},
      {name: "metadataURI", type: "string"},
    ],
  },
] as const;

export const erc20Abi = [
  {
    type: "function",
    name: "approve",
    stateMutability: "nonpayable",
    inputs: [
      {name: "spender", type: "address"},
      {name: "amount", type: "uint256"},
    ],
    outputs: [{type: "bool"}],
  },
  {
    type: "function",
    name: "allowance",
    stateMutability: "view",
    inputs: [
      {name: "owner", type: "address"},
      {name: "spender", type: "address"},
    ],
    outputs: [{type: "uint256"}],
  },
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{name: "account", type: "address"}],
    outputs: [{type: "uint256"}],
  },
  {
    type: "function",
    name: "decimals",
    stateMutability: "view",
    inputs: [],
    outputs: [{type: "uint8"}],
  },
  {
    type: "function",
    name: "mint",
    stateMutability: "nonpayable",
    inputs: [
      {name: "to", type: "address"},
      {name: "amount", type: "uint256"},
    ],
    outputs: [],
  },
] as const;

export const merkleRootManagerAbi = [
  {
    type: "function",
    name: "postRoot",
    stateMutability: "nonpayable",
    inputs: [{name: "root", type: "bytes32"}],
    outputs: [],
  },
  {
    type: "function",
    name: "isKnownRoot",
    stateMutability: "view",
    inputs: [{name: "root", type: "bytes32"}],
    outputs: [{type: "bool"}],
  },
  {
    type: "function",
    name: "latestRoot",
    stateMutability: "view",
    inputs: [],
    outputs: [{type: "bytes32"}],
  },
  {
    type: "function",
    name: "owner",
    stateMutability: "view",
    inputs: [],
    outputs: [{type: "address"}],
  },
] as const;
