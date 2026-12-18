// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IVerifier} from "../interfaces/IVerifier.sol";

/// @dev Test-only. Models a sound proof for exactly one Merkle leaf: returns true only
///      when the Vault asks about `provenLeaf`. Used to show that a valid proof for an
///      attacker's forged leaf cannot redeem a different deposit.
contract LeafPinnedVerifier is IVerifier {
    bytes32 public immutable provenLeaf;

    constructor(bytes32 provenLeaf_) {
        provenLeaf = provenLeaf_;
    }

    function verifyProof(bytes calldata, bytes32, bytes32, bytes32, uint256, uint256, bytes32 commitment)
        external
        view
        returns (bool)
    {
        return commitment == provenLeaf;
    }
}
