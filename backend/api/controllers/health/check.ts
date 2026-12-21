const action: Sails.ActionDefinition = {
  friendlyName: 'Health check',

  description: 'Report that the API is running.',

  inputs: {},

  exits: {
    success: {
      description: 'The API is healthy.',
      statusCode: 200,
    },
  },

  fn: function (_inputs, exits) {
    return exits.success({ status: 'ok' });
  },
};

export = action;
