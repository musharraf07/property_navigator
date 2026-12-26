const { MongoMemoryServer } = require("mongodb-memory-server-core");
MongoMemoryServer.create({
  instance: { ip: "127.0.0.1", port: 27018, dbName: "property_navigator_dev", launchTimeout: 90000 },
  portGeneration: false
}).then(server => {
  console.log("Temporary MongoDB listening on port", server.instanceInfo.port);
  process.once("SIGINT", async () => { await server.stop(); process.exit(0); });
});
