import { network } from 'hardhat';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const { ethers } = await network.create();
const chain = await ethers.provider.getNetwork();
if (chain.chainId !== 31337n) throw new Error('Local development network only');
const nft = await ethers.deployContract('ArtNFT');
await nft.waitForDeployment();
const market = await ethers.deployContract('Marketplace', [await nft.getAddress()]);
await market.waitForDeployment();
const deployment = { chainId: 31337, nft: await nft.getAddress(), marketplace: await market.getAddress() };
const directory = resolve('frontend/src/contracts');
mkdirSync(directory, { recursive: true });
writeFileSync(resolve(directory, 'deployment.json'), JSON.stringify(deployment, null, 2) + '\n');
console.log('Local ArtChain deployment:', deployment);
