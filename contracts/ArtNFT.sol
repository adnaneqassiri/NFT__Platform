// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC721} from
    "@openzeppelin/contracts/token/ERC721/ERC721.sol";

import {ERC721URIStorage} from
    "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";

import {ERC2981} from
    "@openzeppelin/contracts/token/common/ERC2981.sol";

contract ArtNFT is ERC721URIStorage, ERC2981 {

    uint256 public nextTokenId = 1;

    mapping(uint256 => address) private creators;

    uint96 public constant MAX_ROYALTY = 1000;

    event NFTMinted(
        uint256 indexed tokenId,
        address indexed creator,
        string metadataURI,
        uint96 royaltyBps
    );

    constructor() ERC721("ArtChain NFT", "ART") {}

    function mintNFT(
        string calldata metadataURI,
        uint96 royaltyBps
    ) external returns (uint256) {

        require(
            bytes(metadataURI).length > 0,
            "Metadata URI is required"
        );

        require(
            royaltyBps <= MAX_ROYALTY,
            "Royalty exceeds 10%"
        );

        uint256 tokenId = nextTokenId++;

        creators[tokenId] = msg.sender;

        _setTokenRoyalty(
            tokenId,
            msg.sender,
            royaltyBps
        );

        _safeMint(msg.sender, tokenId);

        _setTokenURI(tokenId, metadataURI);

        emit NFTMinted(
            tokenId,
            msg.sender,
            metadataURI,
            royaltyBps
        );

        return tokenId;
    }

    function getCreator(uint256 tokenId)
        external
        view
        returns (address)
    {
        _requireOwned(tokenId);

        return creators[tokenId];
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721URIStorage, ERC2981)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}