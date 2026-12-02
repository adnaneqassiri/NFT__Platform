import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.connect();

const PRICE = ethers.parseEther("1");
const RESALE_PRICE = ethers.parseEther("2");

describe("Marketplace - Fixed Price", function () {

    async function setup() {

        const [artist, buyer1, buyer2] =
            await ethers.getSigners();

        const nft = await ethers.deployContract(
            "ArtNFT"
        );

        await nft.waitForDeployment();

        const marketplace =
            await ethers.deployContract(
                "Marketplace",
                [await nft.getAddress()]
            );

        await marketplace.waitForDeployment();

        const marketAddress =
            await marketplace.getAddress();

        await (await nft.mintNFT(
            "ipfs://test-metadata",
            1000
        )).wait();

        return {
            nft,
            marketplace,
            marketAddress,
            artist,
            buyer1,
            buyer2
        };
    }

    async function setupListedNFT() {

        const context = await setup();

        const {
            nft,
            marketplace,
            marketAddress
        } = context;

        await (await nft.approve(
            marketAddress,
            1
        )).wait();

        await (await marketplace.listNFT(
            1,
            PRICE
        )).wait();

        return context;
    }

    // ==============================
    // LISTING
    // ==============================

    it("Should list an NFT and transfer it to escrow",
        async function () {

        const {
            nft,
            marketplace,
            marketAddress,
            artist
        } = await setupListedNFT();

        const listing =
            await marketplace.listings(1);

        expect(listing.seller)
            .to.equal(artist.address);

        expect(listing.price)
            .to.equal(PRICE);

        expect(listing.active)
            .to.equal(true);

        expect(await nft.ownerOf(1))
            .to.equal(marketAddress);
    });

    // ==============================
    // PRIMARY SALE
    // ==============================

    it("Should complete a primary sale",
        async function () {

        const {
            nft,
            marketplace,
            artist,
            buyer1
        } = await setupListedNFT();

        await expect(
            marketplace.connect(buyer1).buyNFT(
                1,
                { value: PRICE }
            )
        ).to.changeEtherBalance(
            ethers,
            artist,
            PRICE
        );

        expect(await nft.ownerOf(1))
            .to.equal(buyer1.address);

        expect(
            (await marketplace.listings(1)).active
        ).to.equal(false);
    });

    // ==============================
    // SECONDARY SALE AND ROYALTIES
    // ==============================

    it("Should distribute royalties on resale",
        async function () {

        const {
            nft,
            marketplace,
            marketAddress,
            artist,
            buyer1,
            buyer2
        } = await setupListedNFT();

        // Primary sale.
        await (
            await marketplace.connect(buyer1).buyNFT(
                1,
                { value: PRICE }
            )
        ).wait();

        // Buyer 1 becomes the new seller.
        await (
            await nft.connect(buyer1).approve(
                marketAddress,
                1
            )
        ).wait();

        await (
            await marketplace.connect(buyer1).listNFT(
                1,
                RESALE_PRICE
            )
        ).wait();

        // Secondary sale: 10% royalty.
        await expect(
            marketplace.connect(buyer2).buyNFT(
                1,
                { value: RESALE_PRICE }
            )
        ).to.changeEtherBalances(
            ethers,
            [artist, buyer1],
            [
                ethers.parseEther("0.2"),
                ethers.parseEther("1.8")
            ]
        );

        expect(await nft.ownerOf(1))
            .to.equal(buyer2.address);

        expect(await nft.getCreator(1))
            .to.equal(artist.address);

        expect(
            (await marketplace.listings(1)).active
        ).to.equal(false);

        expect(
            await ethers.provider.getBalance(
                marketAddress
            )
        ).to.equal(0n);
    });

    // ==============================
    // CANCELLATION
    // ==============================

    it("Should allow the seller to cancel a listing",
        async function () {

        const {
            nft,
            marketplace,
            artist
        } = await setupListedNFT();

        await (
            await marketplace.cancelListing(1)
        ).wait();

        expect(await nft.ownerOf(1))
            .to.equal(artist.address);

        expect(
            (await marketplace.listings(1)).active
        ).to.equal(false);
    });

    // ==============================
    // INVALID OPERATIONS
    // ==============================

    it("Should reject listing by a non-owner",
        async function () {

        const {
            marketplace,
            buyer1
        } = await setup();

        await expect(
            marketplace.connect(buyer1).listNFT(
                1,
                PRICE
            )
        ).to.be.revertedWith("Not NFT owner");
    });

    it("Should reject listing without approval",
        async function () {

        const { marketplace } = await setup();

        await expect(
            marketplace.listNFT(1, PRICE)
        ).to.be.revertedWith(
            "Marketplace not approved"
        );
    });

    it("Should reject a zero price",
        async function () {

        const { marketplace } = await setup();

        await expect(
            marketplace.listNFT(1, 0)
        ).to.be.revertedWith(
            "Price must be positive"
        );
    });

    it("Should reject incorrect payments",
        async function () {

        const {
            marketplace,
            buyer1
        } = await setupListedNFT();

        await expect(
            marketplace.connect(buyer1).buyNFT(
                1,
                { value: PRICE - 1n }
            )
        ).to.be.revertedWith("Incorrect payment");

        await expect(
            marketplace.connect(buyer1).buyNFT(
                1,
                { value: PRICE + 1n }
            )
        ).to.be.revertedWith("Incorrect payment");
    });

    it("Should prevent sellers from buying their own NFT",
        async function () {

        const { marketplace } =
            await setupListedNFT();

        await expect(
            marketplace.buyNFT(
                1,
                { value: PRICE }
            )
        ).to.be.revertedWith(
            "Seller cannot buy own NFT"
        );
    });

    it("Should reject cancellation by another user",
        async function () {

        const {
            marketplace,
            buyer1
        } = await setupListedNFT();

        await expect(
            marketplace.connect(buyer1)
                .cancelListing(1)
        ).to.be.revertedWith("Not listing seller");
    });

    it("Should prevent buying an already sold NFT",
        async function () {

        const {
            marketplace,
            buyer1,
            buyer2
        } = await setupListedNFT();

        await (
            await marketplace.connect(buyer1).buyNFT(
                1,
                { value: PRICE }
            )
        ).wait();

        await expect(
            marketplace.connect(buyer2).buyNFT(
                1,
                { value: PRICE }
            )
        ).to.be.revertedWith("NFT not listed");
    });

});