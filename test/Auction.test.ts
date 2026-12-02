import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } =
    await network.create();

const STARTING_PRICE = ethers.parseEther("1");
const DURATION = 60;

describe("Marketplace - Auctions", function () {

    async function setup() {

        const [artist, buyer1, buyer2, buyer3] =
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
            buyer2,
            buyer3
        };
    }

    async function setupAuction() {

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

        await (await marketplace.createAuction(
            1,
            STARTING_PRICE,
            DURATION
        )).wait();

        return context;
    }

    // TEST 1
    it("Should create an auction and escrow the NFT",
        async function () {

        const {
            nft,
            marketplace,
            marketAddress,
            artist
        } = await setupAuction();

        const auction = await marketplace.auctions(1);

        expect(auction.active).to.equal(true);

        expect(auction.seller)
            .to.equal(artist.address);

        expect(auction.startingPrice)
            .to.equal(STARTING_PRICE);

        expect(await nft.ownerOf(1))
            .to.equal(marketAddress);
    });

    // TEST 2
    it("Should reject auctions without approval",
        async function () {

        const { marketplace } = await setup();

        await expect(
            marketplace.createAuction(
                1,
                STARTING_PRICE,
                DURATION
            )
        ).to.be.revertedWith(
            "Marketplace not approved"
        );
    });

    // TEST 3
    it("Should accept a valid bid",
        async function () {

        const { marketplace, buyer1 } =
            await setupAuction();

        await (
            await marketplace.connect(buyer1).placeBid(
                1,
                { value: STARTING_PRICE }
            )
        ).wait();

        const auction = await marketplace.auctions(1);

        expect(auction.highestBid)
            .to.equal(STARTING_PRICE);

        expect(auction.highestBidder)
            .to.equal(buyer1.address);
    });

    // TEST 4
    it("Should reject bids below the starting price",
        async function () {

        const { marketplace, buyer1 } =
            await setupAuction();

        await expect(
            marketplace.connect(buyer1).placeBid(
                1,
                { value: STARTING_PRICE - 1n }
            )
        ).to.be.revertedWith(
            "Bid below starting price"
        );
    });

    // TEST 5
    it("Should reject bids below or equal to highest bid",
        async function () {

        const { marketplace, buyer1, buyer2 } =
            await setupAuction();

        await (
            await marketplace.connect(buyer1).placeBid(
                1,
                { value: STARTING_PRICE }
            )
        ).wait();

        await expect(
            marketplace.connect(buyer2).placeBid(
                1,
                { value: STARTING_PRICE }
            )
        ).to.be.revertedWith(
            "Bid must exceed highest bid"
        );
    });

    // TEST 6
    it("Should refund the previous highest bidder",
        async function () {

        const { marketplace, buyer1, buyer2 } =
            await setupAuction();

        await (
            await marketplace.connect(buyer1).placeBid(
                1,
                { value: STARTING_PRICE }
            )
        ).wait();

        await (
            await marketplace.connect(buyer2).placeBid(
                1,
                { value: ethers.parseEther("2") }
            )
        ).wait();

        expect(
            await marketplace.pendingReturns(
                buyer1.address
            )
        ).to.equal(STARTING_PRICE);

        await expect(
            marketplace.connect(buyer1).withdrawRefund()
        ).to.changeEtherBalance(
            ethers,
            buyer1,
            STARTING_PRICE
        );

        expect(
            await marketplace.pendingReturns(
                buyer1.address
            )
        ).to.equal(0n);

        await expect(
            marketplace.connect(buyer1).withdrawRefund()
        ).to.be.revertedWith("No refund available");
    });

    // TEST 7
    it("Should prevent the seller from bidding",
        async function () {

        const { marketplace } =
            await setupAuction();

        await expect(
            marketplace.placeBid(
                1,
                { value: STARTING_PRICE }
            )
        ).to.be.revertedWith(
            "Seller cannot bid"
        );
    });

    // TEST 8
    it("Should reject early auction finalization",
        async function () {

        const { marketplace } =
            await setupAuction();

        await expect(
            marketplace.endAuction(1)
        ).to.be.revertedWith(
            "Auction still running"
        );
    });

    // TEST 9
    it("Should reject bids after expiration",
        async function () {

        const { marketplace, buyer1 } =
            await setupAuction();

        await networkHelpers.time.increase(
            DURATION + 1
        );

        await expect(
            marketplace.connect(buyer1).placeBid(
                1,
                { value: STARTING_PRICE }
            )
        ).to.be.revertedWith("Auction expired");
    });

    // TEST 10
    it("Should return NFT when no bids were placed",
        async function () {

        const { nft, marketplace, artist } =
            await setupAuction();

        await networkHelpers.time.increase(
            DURATION + 1
        );

        await (await marketplace.endAuction(1)).wait();

        expect(await nft.ownerOf(1))
            .to.equal(artist.address);

        expect(
            (await marketplace.auctions(1)).active
        ).to.equal(false);
    });

    // TEST 11
    it("Should transfer NFT to the auction winner",
        async function () {

        const { nft, marketplace, artist, buyer1 } =
            await setupAuction();

        await (
            await marketplace.connect(buyer1).placeBid(
                1,
                { value: STARTING_PRICE }
            )
        ).wait();

        await networkHelpers.time.increase(
            DURATION + 1
        );

        await expect(
            marketplace.connect(buyer1).endAuction(1)
        ).to.changeEtherBalance(
            ethers,
            artist,
            STARTING_PRICE
        );

        expect(await nft.ownerOf(1))
            .to.equal(buyer1.address);

        expect(
            (await marketplace.auctions(1)).active
        ).to.equal(false);
    });

    // TEST 12
    it("Should distribute royalties on auction resale",
        async function () {

        const {
            nft,
            marketplace,
            marketAddress,
            artist,
            buyer1,
            buyer2
        } = await setup();

        // Primary fixed-price sale.
        await (await nft.approve(
            marketAddress,
            1
        )).wait();

        await (await marketplace.listNFT(
            1,
            STARTING_PRICE
        )).wait();

        await (
            await marketplace.connect(buyer1).buyNFT(
                1,
                { value: STARTING_PRICE }
            )
        ).wait();

        // Secondary sale through auction.
        await (
            await nft.connect(buyer1).approve(
                marketAddress,
                1
            )
        ).wait();

        await (
            await marketplace.connect(buyer1).createAuction(
                1,
                STARTING_PRICE,
                DURATION
            )
        ).wait();

        await (
            await marketplace.connect(buyer2).placeBid(
                1,
                { value: ethers.parseEther("2") }
            )
        ).wait();

        await networkHelpers.time.increase(
            DURATION + 1
        );

        await expect(
            marketplace.connect(buyer2).endAuction(1)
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
            await ethers.provider.getBalance(marketAddress)
        ).to.equal(0n);
    });

});