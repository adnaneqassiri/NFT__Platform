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

    struct Auction {
        address seller;
        uint256 startingPrice;
        uint256 highestBid;
        address highestBidder;
        uint256 endTime;
        bool active;
    }

    mapping(uint256 => Auction) public auctions;

    mapping(address => uint256) public pendingReturns;
    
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

    event AuctionCreated(
        uint256 indexed tokenId,
        address indexed seller,
        uint256 startingPrice,
        uint256 endTime
    );

    event BidPlaced(
        uint256 indexed tokenId,
        address indexed bidder,
        uint256 amount
    );

    event AuctionEnded(
        uint256 indexed tokenId,
        address indexed winner,
        uint256 finalPrice,
        uint256 royaltyAmount
    );

    event RefundWithdrawn(
        address indexed bidder,
        uint256 amount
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

    // ==============================
    // CREATE AUCTION
    // ==============================

    function createAuction(
        uint256 tokenId,
        uint256 startingPrice,
        uint256 duration
    ) external nonReentrant {

        require(
            startingPrice > 0,
            "Starting price must be positive"
        );

        require(
            duration > 0,
            "Duration must be positive"
        );

        require(
            nft.ownerOf(tokenId) == msg.sender,
            "Not NFT owner"
        );

        require(
            !auctions[tokenId].active,
            "Auction already active"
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

        uint256 endTime = block.timestamp + duration;

        auctions[tokenId] = Auction({
            seller: msg.sender,
            startingPrice: startingPrice,
            highestBid: 0,
            highestBidder: address(0),
            endTime: endTime,
            active: true
        });

        nft.transferFrom(
            msg.sender,
            address(this),
            tokenId
        );

        emit AuctionCreated(
            tokenId,
            msg.sender,
            startingPrice,
            endTime
        );
    }

    // ==============================
    // PLACE BID
    // ==============================

    function placeBid(uint256 tokenId)
        external
        payable
        nonReentrant
    {
        Auction storage auction = auctions[tokenId];

        require(
            auction.active,
            "Auction not active"
        );

        require(
            block.timestamp < auction.endTime,
            "Auction expired"
        );

        require(
            msg.sender != auction.seller,
            "Seller cannot bid"
        );

        require(
            msg.value >= auction.startingPrice,
            "Bid below starting price"
        );

        require(
            msg.value > auction.highestBid,
            "Bid must exceed highest bid"
        );

        // Credit the previous highest bidder.
        if (auction.highestBidder != address(0)) {
            pendingReturns[auction.highestBidder]
                += auction.highestBid;
        }

        auction.highestBidder = msg.sender;
        auction.highestBid = msg.value;

        emit BidPlaced(
            tokenId,
            msg.sender,
            msg.value
        );
    }

    // ==============================
    // WITHDRAW REFUND
    // ==============================

    function withdrawRefund()
        external
        nonReentrant
    {
        uint256 amount = pendingReturns[msg.sender];

        require(amount > 0, "No refund available");

        pendingReturns[msg.sender] = 0;

        _sendPayment(msg.sender, amount);

        emit RefundWithdrawn(
            msg.sender,
            amount
        );
    }

    // ==============================
    // END AUCTION
    // ==============================

    function endAuction(uint256 tokenId)
        external
        nonReentrant
    {
        Auction memory auction = auctions[tokenId];

        require(
            auction.active,
            "Auction not active"
        );

        require(
            block.timestamp >= auction.endTime,
            "Auction still running"
        );

        delete auctions[tokenId];

        // No bids: return NFT to the seller.
        if (auction.highestBidder == address(0)) {

            nft.safeTransferFrom(
                address(this),
                auction.seller,
                tokenId
            );

            emit AuctionEnded(
                tokenId,
                address(0),
                0,
                0
            );

            return;
        }

        // Reuse the fixed-price settlement logic.
        uint256 royaltyAmount = _settleSale(
            tokenId,
            auction.seller,
            auction.highestBidder,
            auction.highestBid
        );

        emit AuctionEnded(
            tokenId,
            auction.highestBidder,
            auction.highestBid,
            royaltyAmount
        );
    }

}