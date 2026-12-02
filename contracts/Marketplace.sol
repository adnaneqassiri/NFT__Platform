// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ArtNFT} from "./ArtNFT.sol";

import {ReentrancyGuard} from
    "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract Marketplace is ReentrancyGuard {

    ArtNFT public immutable nft;

    struct Listing {
        address seller;
        uint256 price;
        bool active;
    }

    mapping(uint256 => Listing) public listings;

    event NFTListed(
        uint256 indexed tokenId,
        address indexed seller,
        uint256 price
    );

    event NFTSold(
        uint256 indexed tokenId,
        address indexed seller,
        address indexed buyer,
        uint256 price,
        uint256 royaltyAmount
    );

    event ListingCancelled(
        uint256 indexed tokenId,
        address indexed seller
    );

    constructor(address nftAddress) {
        require(
            nftAddress != address(0),
            "Invalid NFT address"
        );

        nft = ArtNFT(nftAddress);
    }

    // ==============================
    // FIXED PRICE LISTING
    // ==============================

    function listNFT(
        uint256 tokenId,
        uint256 price
    ) external nonReentrant {

        require(price > 0, "Price must be positive");

        require(
            nft.ownerOf(tokenId) == msg.sender,
            "Not NFT owner"
        );

        require(
            !listings[tokenId].active,
            "NFT already listed"
        );

        require(
            nft.getApproved(tokenId) == address(this)
            || nft.isApprovedForAll(
                msg.sender,
                address(this)
            ),
            "Marketplace not approved"
        );

        listings[tokenId] = Listing({
            seller: msg.sender,
            price: price,
            active: true
        });

        // Transfer NFT into marketplace escrow.
        nft.transferFrom(
            msg.sender,
            address(this),
            tokenId
        );

        emit NFTListed(
            tokenId,
            msg.sender,
            price
        );
    }

    // ==============================
    // BUY NFT
    // ==============================

    function buyNFT(uint256 tokenId)
        external
        payable
        nonReentrant
    {
        Listing memory listing = listings[tokenId];

        require(listing.active, "NFT not listed");

        require(
            msg.sender != listing.seller,
            "Seller cannot buy own NFT"
        );

        require(
            msg.value == listing.price,
            "Incorrect payment"
        );

        delete listings[tokenId];

        uint256 royaltyAmount = _settleSale(
            tokenId,
            listing.seller,
            msg.sender,
            msg.value
        );

        emit NFTSold(
            tokenId,
            listing.seller,
            msg.sender,
            listing.price,
            royaltyAmount
        );
    }

    // ==============================
    // CANCEL LISTING
    // ==============================

    function cancelListing(uint256 tokenId)
        external
        nonReentrant
    {
        Listing memory listing = listings[tokenId];

        require(listing.active, "NFT not listed");

        require(
            listing.seller == msg.sender,
            "Not listing seller"
        );

        delete listings[tokenId];

        nft.safeTransferFrom(
            address(this),
            listing.seller,
            tokenId
        );

        emit ListingCancelled(
            tokenId,
            listing.seller
        );
    }

    // ==============================
    // SALE SETTLEMENT
    // ==============================

    function _settleSale(
        uint256 tokenId,
        address seller,
        address buyer,
        uint256 salePrice
    ) internal returns (uint256) {

        (
            address royaltyReceiver,
            uint256 royaltyAmount
        ) = nft.royaltyInfo(tokenId, salePrice);

        // If the seller is the royalty beneficiary,
        // send the full amount without splitting it.
        if (seller == royaltyReceiver) {
            royaltyAmount = 0;
        }

        uint256 sellerAmount =
            salePrice - royaltyAmount;

        nft.safeTransferFrom(
            address(this),
            buyer,
            tokenId
        );

        if (royaltyAmount > 0) {
            _sendPayment(
                royaltyReceiver,
                royaltyAmount
            );
        }

        _sendPayment(seller, sellerAmount);

        return royaltyAmount;
    }

    function _sendPayment(
        address receiver,
        uint256 amount
    ) internal {

        if (amount == 0) return;

        (bool success, ) = payable(receiver).call{
            value: amount
        }("");

        require(success, "Payment failed");
    }
}