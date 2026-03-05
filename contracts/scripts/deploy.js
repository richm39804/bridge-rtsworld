import hre from "hardhat";

async function main() {
  console.log("🚀 Deploying GameOracle to Sepolia...");

  const GameOracle = await hre.ethers.getContractFactory("GameOracle");
  const gameOracle = await GameOracle.deploy();

  await gameOracle.waitForDeployment();
  
  const address = await gameOracle.getAddress();
  console.log(`✅ GameOracle deployed to: ${address}`);
  console.log(`📝 Update .env with: CONTRACT_ADDRESS="${address}"`);
  
  console.log("\n⏳ Waiting for block confirmations...");
  await new Promise(r => setTimeout(r, 30000));
  
  try {
    await hre.run("verify:verify", {
      address: address,
      constructorArguments: []
    });
    console.log("✅ Contract verified on Etherscan!");
  } catch (e) {
    console.log("⚠️ Verification skipped (may need manual verification)");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});