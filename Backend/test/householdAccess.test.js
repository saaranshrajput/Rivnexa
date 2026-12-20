import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Household from "../models/Household.js";
import { requireHouseholdMember } from "../controllers/householdController.js";

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("household middleware only continues for a member of that household", async (t) => {
  const originalFindById = Household.findById;
  const householdId = new mongoose.Types.ObjectId().toString();
  const memberId = new mongoose.Types.ObjectId();

  t.after(() => {
    Household.findById = originalFindById;
  });

  await t.test("allows a matching household member", async () => {
    const household = { members: [{ user: memberId }] };
    Household.findById = async () => household;

    const req = {
      params: { householdId },
      user: { _id: memberId },
    };
    const res = createResponse();
    let nextCalled = false;

    await requireHouseholdMember(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.household, household);
  });

  await t.test("blocks a user who is not in the requested household", async () => {
    Household.findById = async () => ({ members: [] });

    const req = {
      params: { householdId },
      user: { _id: memberId },
    };
    const res = createResponse();
    let nextCalled = false;

    await requireHouseholdMember(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 403);
  });

  await t.test("rejects an invalid household id before querying", async () => {
    let queryCalled = false;
    Household.findById = async () => {
      queryCalled = true;
      return null;
    };

    const req = {
      params: { householdId: "invalid-id" },
      user: { _id: memberId },
    };
    const res = createResponse();

    await requireHouseholdMember(req, res, () => {});

    assert.equal(queryCalled, false);
    assert.equal(res.statusCode, 400);
  });
});
