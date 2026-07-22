module.exports = {
  preset: "jest-expo",
  testPathIgnorePatterns: ["/node_modules/", "/.expo/", "/android/", "/ios/"],
  setupFiles: ["./jest.setup.js"],
};
