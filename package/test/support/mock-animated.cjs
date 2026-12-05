function mockAnimated(ScrollView) {
  return {
    ScrollView,
    Text: "Text",
    Value: class {
      constructor(value) { this.value = value; }
      setValue(value) { this.value = value; }
      interpolate(config) { return config; }
    },
    event: (_, { listener }) => listener,
  };
}

module.exports = { mockAnimated };
