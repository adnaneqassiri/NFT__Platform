const IPFS_API = "http://127.0.0.1:5001/api/v0";

const IPFS_GATEWAY = "http://127.0.0.1:8080/ipfs";

// ==========================================
// UPLOAD FILE TO IPFS
// ==========================================

export async function uploadToIPFS(file) {
  const formData = new FormData();

  formData.append("file", file);

  const response = await fetch(
    `${IPFS_API}/add?pin=true&cid-version=1`,
    {
      method: "POST",
      body: formData,
    }
  );

  if (!response.ok) {
    throw new Error(
      `IPFS upload failed: ${response.status}`
    );
  }

  const result = await response.json();

  if (!result.Hash) {
    throw new Error("IPFS did not return a CID");
  }

  return result.Hash;
}

// ==========================================
// CREATE AND UPLOAD NFT METADATA
// ==========================================

export async function uploadNFTMetadata({
  name,
  description,
  image,
}) {
  if (!name?.trim()) {
    throw new Error("NFT name is required");
  }

  if (!image) {
    throw new Error("NFT image is required");
  }

  const allowedTypes = [
    "image/png",
    "image/jpeg",
    "image/webp",
  ];

  if (!allowedTypes.includes(image.type)) {
    throw new Error("Unsupported image format");
  }

  if (image.size > 10 * 1024 * 1024) {
    throw new Error("Image must be smaller than 10 MB");
  }

  // 1. Upload the artwork.

  const imageCID = await uploadToIPFS(image);

  // 2. Create NFT metadata.

  const metadata = {
    name: name.trim(),
    description: description?.trim() || "",
    image: `ipfs://${imageCID}`,
  };

  // 3. Convert metadata into a JSON file.

  const metadataFile = new File(
    [JSON.stringify(metadata, null, 2)],
    "metadata.json",
    {
      type: "application/json",
    }
  );

  // 4. Upload metadata to IPFS.

  const metadataCID = await uploadToIPFS(
    metadataFile
  );

  // 5. Return the NFT metadata reference.

  return {
    imageCID,
    metadataCID,
    metadataURI: `ipfs://${metadataCID}`,
    metadata,
  };
}

// ==========================================
// CONVERT IPFS URI TO HTTP URL
// ==========================================

export function ipfsToHttp(uri) {
  if (typeof uri !== "string") {
    throw new Error("Invalid IPFS URI");
  }

  if (!uri.startsWith("ipfs://")) {
    throw new Error("Unsupported URI");
  }

  const path = uri.slice(7);

  return `${IPFS_GATEWAY}/${path}`;
}

// ==========================================
// FETCH NFT METADATA
// ==========================================

export async function fetchNFTMetadata(uri) {
  const response = await fetch(ipfsToHttp(uri));

  if (!response.ok) {
    throw new Error("Unable to load NFT metadata");
  }

  return await response.json();
}