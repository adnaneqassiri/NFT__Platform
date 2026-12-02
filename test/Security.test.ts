import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } =
    await network.create();

const PRICE = ethers.parseEther("1");
const HIGHER_PRICE = ethers.parseEther("2");
const DURATION = 60;

describe("Marketplace - Additional Security Tests", function () {

    async function setup(royaltyBps = 1000) {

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
            royaltyBps
        )).wait();

        await (await nft.approve(
            marketAddress,
            1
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

    // TEST 1: Invalid auction parameters.

    it("Should reject invalid auction parameters",
        async function () {

        const { marketplace } = await setup();

        await expect(
            marketplace.createAuction(
                1, 0, DURATION
            )
        ).to.be.revertedWith(
            "Starting price must be positive"
        );

        await expect(
            marketplace.createAuction(
                1, PRICE, 0
            )
        ).to.be.revertedWith(
            "Duration must be positive"
        );
    });

    // TEST 2: Fixed-price and auction exclusivity.

    it("Should prevent simultaneous listing and auction",
        async function () {

        const {
            nft,
            marketplace,
            marketAddress
        } = await setup();

        await (
            await marketplace.listNFT(1, PRICE)
        ).wait();

        await expect(
            marketplace.createAuction(
                1, PRICE, DURATION
            )
        ).to.be.revertedWith("Not NFT owner");

        await (await nft.mintNFT(
            "ipfs://second-metadata",
            500
        )).wait();

        await (
            await nft.approve(marketAddress, 2)
        ).wait();

        await (
            await marketplace.createAuction(
                2, PRICE, DURATION
            )
        ).wait();

        await expect(
            marketplace.listNFT(2, PRICE)
        ).to.be.revertedWith("Not NFT owner");

        expect(
            (await marketplace.listings(1)).active
        ).to.equal(true);

        expect(
            (await marketplace.auctions(2)).active
        ).to.equal(true);
    });

    // TEST 3: Double finalization.

    it("Should prevent finalizing an auction twice",
        async function () {

        const { marketplace, buyer1 } =
            await setup();

        await (
            await marketplace.createAuction(
                1, PRICE, DURATION
            )
        ).wait();

        await (
            await marketplace.connect(buyer1).placeBid(
                1,
                { value: PRICE }
            )
        ).wait();

        await networkHelpers.time.increase(
            DURATION + 1
        );

        await (
            await marketplace.endAuction(1)
        ).wait();

        await expect(
            marketplace.endAuction(1)
        ).to.be.revertedWith("Auction not active");
    });

    // TEST 4: Multiple auctions and refund isolation.

    it("Should preserve funds across multiple auctions",
        async function () {

        const {
            nft,
            marketplace,
            marketAddress,
            buyer1,
            buyer2
        } = await setup();

        // Create a second NFT.
        await (await nft.mintNFT(
            "ipfs://second-metadata",
            1000
        )).wait();

        await (
            await nft.approve(marketAddress, 2)
        ).wait();

        // Create two independent auctions.
        await (
            await marketplace.createAuction(
                1, PRICE, DURATION
            )
        ).wait();

        await (
            await marketplace.createAuction(
                2, PRICE, DURATION
            )
        ).wait();

        // First auction.
        await (
            await marketplace.connect(buyer1).placeBid(
                1,
                { value: PRICE }
            )
        ).wait();

        await (
            await marketplace.connect(buyer2).placeBid(
                1,
                { value: HIGHER_PRICE }
            )
        ).wait();

        // Second auction.
        await (
            await marketplace.connect(buyer1).placeBid(
                2,
                { value: PRICE }
            )
        ).wait();

        expect(
            await marketplace.pendingReturns(
                buyer1.address
            )
        ).to.equal(PRICE);

        await networkHelpers.time.increase(
            DURATION + 1
        );

        // Finalize first auction.
        await (
            await marketplace.endAuction(1)
        ).wait();

        expect(await nft.ownerOf(1))
            .to.equal(buyer2.address);

        // Withdraw previous bid.
        await (
            await marketplace.connect(buyer1)
                .withdrawRefund()
        ).wait();

        // Second auction funds must remain available.
        expect(
            await ethers.provider.getBalance(
                marketAddress
            )
        ).to.equal(PRICE);

        // Finalize second auction.
        await (
            await marketplace.endAuction(2)
        ).wait();

        expect(await nft.ownerOf(2))
            .to.equal(buyer1.address);

        expect(
            await ethers.provider.getBalance(
                marketAddress
            )
        ).to.equal(0n);
    });

    // TEST 5: Zero royalty.

    it("Should support resale with zero royalties",
        async function () {

        const {
            nft,
            marketplace,
            marketAddress,
            artist,
            buyer1,
            buyer2
        } = await setup(0);

        await (
            await marketplace.listNFT(1, PRICE)
        ).wait();

        await (
            await marketplace.connect(buyer1).buyNFT(
                1,
                { value: PRICE }
            )
        ).wait();

        await (
            await nft.connect(buyer1).approve(
                marketAddress,
                1
            )
        ).wait();

        await (
            await marketplace.connect(buyer1).listNFT(
                1,
                HIGHER_PRICE
            )
        ).wait();

        await expect(
            marketplace.connect(buyer2).buyNFT(
                1,
                { value: HIGHER_PRICE }
            )
        ).to.changeEtherBalances(
            ethers,
            [artist, buyer1],
            [0n, HIGHER_PRICE]
        );

        expect(await nft.ownerOf(1))
            .to.equal(buyer2.address);
    });

});