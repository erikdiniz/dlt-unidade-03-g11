import hre from "hardhat";

async function main(): Promise<void> {
  console.log("Iniciando deploy do SPDIRegistry...");

  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploy executado pela conta:", deployer.address);

  const SPDI = await hre.ethers.getContractFactory("SPDIRegistry");
  const spdi = await SPDI.deploy();

  await spdi.waitForDeployment();
  const address = await spdi.getAddress();

  console.log("---------------------------------------");
  console.log("SPDIRegistry implantado com sucesso!");
  console.log("Endereço do Contrato:", address);
  console.log("---------------------------------------");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});