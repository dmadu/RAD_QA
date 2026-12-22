/**
 * PUT /api/me/conversation
 *
 * Stores the caller's Copilot Direct Line conversation ID on their own User
 * record and returns the updated User (model attribute names, snake_case).
 *
 * - Authentication is enforced by the is-authenticated policy ('*').
 * - Input validation failures (missing / non-string / over-length
 *   conversationId) are rejected by Sails before fn runs and are rendered by
 *   api/responses/badRequest as the standard VALIDATION_ERROR body.
 * - Only req.identity.oid is used to select the row; any id/userId fields in
 *   the body are not declared as inputs and are therefore ignored.
 * - Errors are not caught here; Sails routes them to serverError.
 */
import type { Request } from 'express';

interface UpdateConversationInputs {
  conversationId: string;
}

interface CallerIdentity {
  oid: string;
  [claim: string]: unknown;
}

interface IdentityRequest {
  identity?: CallerIdentity;
}

module.exports = {
  friendlyName: 'Update conversation',

  description:
    "Persist the caller's Copilot Direct Line conversation ID on their own user record.",

  inputs: {
    conversationId: {
      type: 'string',
      required: true,
      maxLength: 255,
      description: 'The active Direct Line conversation ID.',
    },
  },

  exits: {
    success: {
      description: 'The updated user record.',
      statusCode: 200,
    },
  },

  fn: async function (
    this: { req: Request },
    inputs: UpdateConversationInputs,
  ): Promise<unknown> {
    // req.identity is set by the is-authenticated policy (api/lib/request-identity.ts).
    const identity = (this.req as unknown as IdentityRequest).identity;
    if (!identity || typeof identity.oid !== 'string' || identity.oid.length === 0) {
      // Should be impossible behind is-authenticated; surface as a server error.
      throw new Error('Request identity is missing after authentication.');
    }

    // Provision the caller exactly the way GET /api/me does.
    await sails.helpers.upsertCurrentUser.with({ identity });

    const updated = await User.updateOne({ id: identity.oid }).set({
      conversation_id: inputs.conversationId,
    });

    if (!updated) {
      throw new Error('Current user could not be updated after provisioning.');
    }

    return updated;
  },
};
