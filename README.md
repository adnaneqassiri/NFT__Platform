# ArtChain

ArtChain is a decentralized marketplace for minting and trading digital artwork on a local Ethereum network. It was developed for the Blockchain Fundamentals module at ENSA Tétouan.

![ArtChain Explore page with the marketplace gallery](docs/images/09_frontend_explore.png)

## Overview

ArtChain gives artists a way to track who owns a token representing their work and receive a share of later sales. It records NFT ownership and creator royalties on Ethereum, settles sales through a marketplace contract, and stores artwork and metadata on a local IPFS node.

## Features

- Mint ERC-721 NFTs with IPFS metadata and a creator royalty of up to 10%.
- Search and filter listed artwork, view token details, and manage a collection.
- List, buy, and cancel fixed-price listings. The marketplace holds listed NFTs in escrow.
- Run timed auctions with a live countdown, withdraw outbid funds, and finalize expired auctions.
- Use one of three simulated Hardhat accounts or sign transactions with a Hardhat development account imported into MetaMask.

## Architecture

![ArtChain architecture showing the frontend, Web3 layer, smart contracts, and IPFS](docs/images/architecture_globale.png)

The React frontend uses Ethers.js to read from Hardhat over JSON-RPC. Transactions use either an unlocked Hardhat account through the local RPC or a MetaMask signer through an Ethers.js `BrowserProvider`. `ArtNFT` stores ownership, creator and royalty information, and the metadata URI. `Marketplace` handles escrow, sales, auctions, and refunds. The frontend pins the artwork and its JSON metadata through the Kubo API before minting, then retrieves both through the local IPFS gateway.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Smart contracts | Solidity 0.8.28, OpenZeppelin Contracts 5, ERC-721, EIP-2981 |
| Local network and tests | Hardhat 3, Mocha, Chai |
| Frontend | React, Vite, Tailwind CSS, React Router, Framer Motion, Lucide React, Sonner |
| Ethereum and storage | Ethers.js 6, MetaMask, IPFS Kubo |

## Smart Contracts

- [`ArtNFT.sol`](contracts/ArtNFT.sol) mints ERC-721 tokens, records the original creator, stores the metadata URI, and implements EIP-2981 royalty queries.
- [`Marketplace.sol`](contracts/Marketplace.sol) escrows listed NFTs, settles fixed-price sales and auctions, and tracks refunds for outbid participants. Anyone can finalize an expired auction. An auction with zero bids returns the NFT to its seller.

EIP-2981 provides the royalty recipient and the amount for a given sale price. `Marketplace` executes the payment when it settles an ArtChain sale. If the seller is the royalty recipient, the seller receives the full price in one payment.

## Project Structure

```text
contracts/          ArtNFT and Marketplace contracts
scripts/            Local deployment script
test/               Hardhat and Mocha contract tests
frontend/
├── public/         Artwork and static assets
└── src/
    ├── components/ Shared UI components
    ├── context/    Web3 state and transaction handling
    ├── contracts/  Local deployment addresses
    ├── pages/      Marketplace, creation, details, and collection
    └── services/   Ethers.js, contract ABIs, and IPFS integration
docs/
├── images/         Report figures and screenshots
├── logos/          Institutional logo
├── rapport.tex     Academic report source
└── rapport.pdf     Final academic report
hardhat.config.ts   Solidity and local network configuration
```

## Getting Started

Use Linux with Git, Node.js 24 and npm, and the `ipfs` CLI. Install the MetaMask browser extension if you want to use the external wallet. The first dependency install and Solidity compiler download require internet access. [Kubo installation guide](https://docs.ipfs.tech/install/command-line/)

```bash
git clone https://github.com/adnaneqassiri/Blockchain.git
cd Blockchain
npm ci
npm ci --prefix frontend
```

**Terminal 1** · Start the local Ethereum node from the repository root. Its RPC endpoint is `http://127.0.0.1:8545` and its chain ID is `31337`.

```bash
npx hardhat node --network hardhatMainnet
```

**Terminal 2** · Deploy both contracts from the repository root once the node is ready. The script writes their addresses and chain ID to `frontend/src/contracts/deployment.json`. The frontend ABIs are defined in `frontend/src/services/blockchain.js`.

```bash
npx hardhat run scripts/deploy.ts --network localhost
```

Run the deployment command for a fresh Hardhat node. To continue an existing experiment, keep its node running and use its deployment addresses.

**Terminal 3** · On first use, initialize the local Kubo repository with `ipfs init`. Before starting the daemon, allow the Vite development origins to access the Kubo upload API. [Kubo RPC API](https://docs.ipfs.tech/reference/kubo/rpc/)

```bash
ipfs init
ipfs config --json API.HTTPHeaders.Access-Control-Allow-Origin '["http://localhost:5173","http://127.0.0.1:5173"]'
ipfs config --json API.HTTPHeaders.Access-Control-Allow-Methods '["POST"]'
ipfs daemon --offline
```

For an initialized repository, start with the configuration commands. Keep the API on `127.0.0.1:5001` and the gateway on `127.0.0.1:8080`, the Kubo defaults. Apply any configuration changes before launching the daemon so it loads them at startup.

**Terminal 4** · Start Vite from the frontend directory. Keep port `5173` available so the browser origin matches the Kubo configuration.

```bash
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Choose **Artist — local #0**, **Buyer 1 — local #1**, or **Buyer 2 — local #2** to transact directly through Hardhat. On a fresh deployment, mint and list an NFT to populate the gallery.

## MetaMask Configuration

Add a custom network to MetaMask using these settings. [MetaMask network setup](https://support.metamask.com/configure/networks/how-to-add-a-custom-network-rpc/)

| Setting | Value |
| --- | --- |
| Network name | Hardhat Local |
| RPC URL | `http://127.0.0.1:8545` |
| Chain ID | `31337` |
| Currency symbol | `ETH` |

1. In the MetaMask account menu, choose **Add wallet**, then **Import an account**. Use the private key of a development account printed by your running Hardhat node. [MetaMask account import](https://support.metamask.com/start/use-an-existing-wallet/)
2. Select **Hardhat Local** and the imported account in MetaMask. In ArtChain, click **External wallet** and approve the connection.
3. Review and confirm ArtChain transactions in MetaMask. For example, mint an NFT from the **Create** page.

**Hardhat development keys are publicly known. Never use them with real funds.**

## Testing

Run these commands from the repository root.

```bash
npx hardhat compile
npx hardhat test
npm run build --prefix frontend
npm run lint --prefix frontend
```

Final verification recorded **37 passing smart contract tests** covering minting and metadata, ERC-721 and EIP-2981 support, ownership transfers, sales and royalties, auction settlement and refunds, and transaction constraints. The production build and lint command both completed successfully.

## Application Screenshots

![Create NFT form with artwork preview](docs/images/10_frontend_create.png)

![NFT auction details with a countdown and bid form](docs/images/11_frontend_auction.png)

![MetaMask asking for confirmation of an ArtChain mint transaction](docs/images/30_metamask_transaction.png)

## Documentation

The academic report describes the architecture, contract design, test results, and functional experiments, including the MetaMask mint. [Academic report (PDF)](docs/rapport.pdf) · [LaTeX source](docs/rapport.tex)

## Authors

- Said Jadli
- Adnane Qassiri
- Yasser Nadi

ENSA Tétouan — Data Science, Big Data and Artificial Intelligence

Blockchain Fundamentals · Supervisor Prof. Imad Sassi · Academic year 2026–2027

## Development Environment

ArtChain is an academic prototype. It runs on a local Ethereum network with test ETH and stores files on an offline local Kubo node.
