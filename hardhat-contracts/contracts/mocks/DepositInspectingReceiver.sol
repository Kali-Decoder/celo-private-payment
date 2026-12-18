// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC721Receiver} from "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";

interface IVaultDeposits {
    function deposits(uint256 depositId)
        external
        view
        returns (uint256 tokenId, bytes32 commitment, bool redeemed, address token, uint256 amount);
}

interface IPaymentNFTMeta {
    function metaOf(uint256 tokenId) external view returns (uint256 depositId, string memory metadataURI);
}

/// @dev Test-only. Records what Vault / PaymentNFT state looks like from inside
///      onERC721Received during a deposit mint.
contract DepositInspectingReceiver is IERC721Receiver {
    IVaultDeposits public immutable vault;
    bytes32 public seenCommitment;
    uint256 public seenAmount;
    string public seenURI;

    constructor(address vault_) {
        vault = IVaultDeposits(vault_);
    }

    function onERC721Received(address, address, uint256 tokenId, bytes calldata)
        external
        returns (bytes4)
    {
        (uint256 depositId, string memory uri) = IPaymentNFTMeta(msg.sender).metaOf(tokenId);
        (, bytes32 commitment,,, uint256 amount) = vault.deposits(depositId);
        seenCommitment = commitment;
        seenAmount = amount;
        seenURI = uri;
        return IERC721Receiver.onERC721Received.selector;
    }
}
