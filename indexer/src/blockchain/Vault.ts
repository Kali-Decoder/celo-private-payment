import {parseAbiItem} from "viem";

/** Must match `event Deposit` in Vault.sol exactly; any difference silently matches no logs. */
export const depositEvent = parseAbiItem(
  "event Deposit(bytes32 indexed commitment, uint32 indexed leafIndex, address indexed token, uint256 amount, uint256 depositId, uint256 tokenId)"
);

/** ABI used for root posting. */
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
    outputs: [{name: "", type: "bool"}],
  },
  {
    type: "function",
    name: "latestRoot",
    stateMutability: "view",
    inputs: [],
    outputs: [{name: "", type: "bytes32"}],
  },
] as const;
