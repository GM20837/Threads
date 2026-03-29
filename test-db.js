const mongoose = require("mongoose");

(async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URL);
    console.log("✅ CONECTOU NO MONGO");
    process.exit(0);
  } catch (err) {
    console.error("❌ NÃO CONECTOU", err);
    process.exit(1);
  }
})();
