import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.connect();

// Temporary URI used only for local tests.
const metadataURI = "ipfs://test-metadata";

describe("ArtNFT", function () {

    async function deployNFT() {
        const [artist, buyer] = await ethers.getSigners();

        const nft = await ethers.deployContract("ArtNFT");

        await nft.waitForDeployment();

        return { nft, artist, buyer };
    }

    it("Should have the correct name and symbol", async function () {

        const { nft } = await deployNFT();

        expect(await nft.name()).to.equal("ArtChain NFT");

        expect(await nft.symbol()).to.equal("ART");
    });

    it("Should mint an NFT to the artist", async function () {

        const { nft, artist } = await deployNFT();

        await (await nft.mintNFT(metadataURI, 500)).wait();

        expect(await nft.ownerOf(1))
            .to.equal(artist.address);

        expect(await nft.balanceOf(artist.address))
            .to.equal(1n);

        expect(await nft.getCreator(1))
            .to.equal(artist.address);
    });

    it("Should store the metadata URI", async function () {

        const { nft } = await deployNFT();

        await (await nft.mintNFT(metadataURI, 500)).wait();

        expect(await nft.tokenURI(1))
            .to.equal(metadataURI);
    });

    it("Should assign unique token IDs", async function () {

        const { nft, artist } = await deployNFT();

        await (await nft.mintNFT(metadataURI, 500)).wait();
        await (await nft.mintNFT(metadataURI, 500)).wait();

        expect(await nft.ownerOf(1))
            .to.equal(artist.address);

        expect(await nft.ownerOf(2))
            .to.equal(artist.address);

        expect(await nft.nextTokenId())
            .to.equal(3n);
    });

    it("Should calculate royalties correctly", async function () {

        const { nft, artist } = await deployNFT();

        await (await nft.mintNFT(metadataURI, 1000)).wait();

        const [receiver, amount] =
            await nft.royaltyInfo(1, 20000n);

        expect(receiver)
            .to.equal(artist.address);

        expect(amount)
            .to.equal(2000n);
    });

    it("Should preserve the creator after a transfer", async function () {

        const { nft, artist, buyer } = await deployNFT();

        await (await nft.mintNFT(metadataURI, 500)).wait();

        await (await nft.transferFrom(
            artist.address,
            buyer.address,
            1
        )).wait();

        expect(await nft.ownerOf(1))
            .to.equal(buyer.address);

        expect(await nft.getCreator(1))
            .to.equal(artist.address);

        const [receiver, amount] =
            await nft.royaltyInfo(1, 20000n);

        expect(receiver)
            .to.equal(artist.address);

        expect(amount)
            .to.equal(1000n);
    });

    it("Should reject royalties above 10%", async function () {

        const { nft } = await deployNFT();

        await expect(
            nft.mintNFT(metadataURI, 1500)
        ).to.be.revertedWith("Royalty exceeds 10%");
    });

    it("Should reject empty metadata URI", async function () {

        const { nft } = await deployNFT();

        await expect(
            nft.mintNFT("", 500)
        ).to.be.revertedWith("Metadata URI is required");
    });

    it("Should support ERC-721 and ERC-2981", async function () {

        const { nft } = await deployNFT();

        expect(await nft.supportsInterface("0x80ac58cd"))
            .to.equal(true);

        expect(await nft.supportsInterface("0x2a55205a"))
            .to.equal(true);
    });

});