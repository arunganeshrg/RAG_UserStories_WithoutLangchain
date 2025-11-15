const { MongoClient } = require("mongodb");
const config = require("../config/config");
const logger = require("../config/logger");

class DatabaseConnection {
  constructor() {
    this.client = null;
    this.db = null;
  }

  async connect() {
    try {
      if (!config.mongodb.uri) {
        throw new Error("MongoDB URI not configured");
      }

      this.client = new MongoClient(config.mongodb.uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });

      await this.client.connect();
      this.db = this.client.db(config.mongodb.dbName);

      logger.info("Connected to MongoDB Atlas");
      return this.db;
    } catch (error) {
      logger.error("Failed to connect to MongoDB:", error);
      throw error;
    }
  }

  async disconnect() {
    try {
      if (this.client) {
        await this.client.close();
        logger.info("Disconnected from MongoDB");
      }
    } catch (error) {
      logger.error("Error disconnecting from MongoDB:", error);
      throw error;
    }
  }

  getDatabase() {
    if (!this.db) {
      throw new Error("Database not connected. Call connect() first.");
    }
    return this.db;
  }

  getCollection(collectionName = config.mongodb.collectionName) {
    return this.getDatabase().collection(collectionName);
  }

  async healthCheck() {
    try {
      if (!this.client) {
        return { status: "disconnected" };
      }

      const adminDb = this.client.db("admin");
      const result = await adminDb.command({ ping: 1 });

      return {
        status: "connected",
        ping: result.ok === 1 ? "success" : "failed",
        database: config.mongodb.dbName,
      };
    } catch (error) {
      logger.error("Database health check failed:", error);
      return {
        status: "error",
        error: error.message,
      };
    }
  }
}

// Create singleton instance
const dbConnection = new DatabaseConnection();

module.exports = dbConnection;
