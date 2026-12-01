module.exports = {
  presets: [
    [
      "babel-preset-expo",
      {
        web: { enableBabelRuntime: false },
        native: { enableBabelRuntime: false },
      },
    ],
  ],
};
