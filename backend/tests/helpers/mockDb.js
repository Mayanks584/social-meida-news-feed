import mongoose from "mongoose";
import { mock } from "node:test";
import { User } from "../../src/model/user.model.js";
import { Post } from "../../src/model/post.model.js";
import { Comment } from "../../src/model/comment.model.js";
import { Like } from "../../src/model/like.model.js";
import { Follow } from "../../src/model/follow.model.js";
import { Notification } from "../../src/model/notification.model.js";
import { Bookmark } from "../../src/model/bookmark.model.js";

function toIdString(val) {
  if (!val) return null;
  if (typeof val === "string") return val;
  if (val instanceof mongoose.Types.ObjectId) return val.toString();
  if (val._id) return toIdString(val._id);
  return String(val);
}

function matchesCondition(docValue, cond) {
  if (cond && typeof cond === "object" && !(cond instanceof mongoose.Types.ObjectId) && !(cond instanceof Date) && !Array.isArray(cond)) {
    if ("$in" in cond) {
      const set = new Set(cond.$in.map(toIdString));
      return set.has(toIdString(docValue));
    }
    if ("$nin" in cond) {
      const set = new Set(cond.$nin.map(toIdString));
      return !set.has(toIdString(docValue));
    }
    if ("$lt" in cond) {
      return toIdString(docValue) < toIdString(cond.$lt);
    }
    if ("$gt" in cond) {
      return Number(docValue) > Number(cond.$gt);
    }
    if ("$gte" in cond) {
      return Number(docValue) >= Number(cond.$gte);
    }
  }
  if (cond === null) {
    return docValue === null || docValue === undefined;
  }
  return toIdString(docValue) === toIdString(cond);
}

function matchesFilter(doc, filter = {}) {
  for (const [key, value] of Object.entries(filter)) {
    if (key === "$or") {
      if (!value.some((sub) => matchesFilter(doc, sub))) return false;
      continue;
    }
    if (!matchesCondition(doc[key], value)) {
      return false;
    }
  }
  return true;
}

function applySelect(doc, selectStr) {
  if (!doc || !selectStr) return { ...doc };
  const tokens = selectStr.trim().split(/\s+/);
  const exclude = tokens.every((t) => t.startsWith("-"));
  if (exclude) {
    const out = { ...doc };
    for (const token of tokens) {
      delete out[token.slice(1)];
    }
    return out;
  }
  const out = { _id: doc._id };
  for (const token of tokens) {
    if (token in doc) {
      out[token] = doc[token];
    }
  }
  return out;
}

function applyUpdate(doc, update) {
  const next = { ...doc };
  if (update.$inc) {
    for (const [field, amount] of Object.entries(update.$inc)) {
      next[field] = (Number(next[field]) || 0) + amount;
    }
  }
  if (update.$set) {
    for (const [field, val] of Object.entries(update.$set)) {
      next[field] = val;
    }
  }
  if (update.$unset) {
    for (const field of Object.keys(update.$unset)) {
      delete next[field];
    }
  }
  return next;
}

export function createInMemoryStore() {
  const collections = new Map([
    [User, []],
    [Post, []],
    [Comment, []],
    [Like, []],
    [Follow, []],
    [Notification, []],
    [Bookmark, []],
  ]);

  const refMap = {
    authorId: User,
    userId: User,
    initiatorId: User,
    followerId: User,
    followeeId: User,
  };

  function wrapDoc(Model, rawDoc) {
    if (!rawDoc) return null;
    const copy = { ...rawDoc };
    const doc = Object.assign(copy, {
      toObject() {
        const plain = {};
        for (const [k, v] of Object.entries(this)) {
          if (typeof v !== "function") {
            plain[k] = v;
          }
        }
        return plain;
      },
      async populate(field, selectStr) {
        const RefModel = refMap[field];
        if (RefModel && this[field]) {
          const refId = toIdString(this[field]);
          const found = collections.get(RefModel).find((d) => toIdString(d._id) === refId);
          this[field] = found ? applySelect(found, selectStr) : null;
        }
        return this;
      },
      async save() {
        const list = collections.get(Model);
        const idx = list.findIndex((d) => toIdString(d._id) === toIdString(this._id));
        const plain = this.toObject();
        plain.updatedAt = new Date();
        if (idx >= 0) {
          list[idx] = plain;
        } else {
          list.push(plain);
        }
        return this;
      },
      async deleteOne() {
        const list = collections.get(Model);
        const idx = list.findIndex((d) => toIdString(d._id) === toIdString(this._id));
        if (idx >= 0) {
          list.splice(idx, 1);
          return { deletedCount: 1 };
        }
        return { deletedCount: 0 };
      },
      ...(Model === User
        ? {
            async isPasswordCorrect(candidate) {
              return this.password === candidate;
            },
          }
        : {}),
    });
    return doc;
  }

  function makeQuery(Model, filter, { single = false } = {}) {
    const state = {
      sortSpec: null,
      skipCount: 0,
      limitCount: null,
      selectStr: null,
      populates: [],
      isLean: false,
      distinctField: null,
    };

    const query = {
      sort(spec) {
        state.sortSpec = spec;
        return this;
      },
      skip(n) {
        state.skipCount = n;
        return this;
      },
      limit(n) {
        state.limitCount = n;
        return this;
      },
      select(str) {
        state.selectStr = str;
        return this;
      },
      populate(field, selectStr) {
        state.populates.push({ field, selectStr });
        return this;
      },
      lean() {
        state.isLean = true;
        return this;
      },
      distinct(field) {
        state.distinctField = field;
        return this;
      },
      async exec() {
        let items = collections
          .get(Model)
          .filter((d) => matchesFilter(d, filter))
          .map((d) => ({ ...d }));

        if (state.sortSpec) {
          const entries = Object.entries(state.sortSpec);
          items.sort((a, b) => {
            for (const [field, dir] of entries) {
              const av = field === "_id" ? toIdString(a._id) : a[field] instanceof Date ? a[field].getTime() : a[field];
              const bv = field === "_id" ? toIdString(b._id) : b[field] instanceof Date ? b[field].getTime() : b[field];
              if (av < bv) return -1 * dir;
              if (av > bv) return 1 * dir;
            }
            return 0;
          });
        }

        if (state.distinctField) {
          const seen = new Set();
          const result = [];
          for (const item of items) {
            const val = item[state.distinctField];
            const key = toIdString(val);
            if (!seen.has(key)) {
              seen.add(key);
              result.push(val);
            }
          }
          return result;
        }

        if (single) {
          const first = items[0];
          if (!first) return null;
          let result = state.selectStr ? applySelect(first, state.selectStr) : { ...first };
          const wrapped = wrapDoc(Model, result);
          for (const p of state.populates) {
            await wrapped.populate(p.field, p.selectStr);
          }
          return state.isLean ? wrapped.toObject() : wrapped;
        }

        if (state.skipCount > 0) {
          items = items.slice(state.skipCount);
        }
        if (state.limitCount !== null) {
          items = items.slice(0, state.limitCount);
        }

        const results = [];
        for (const item of items) {
          const selected = state.selectStr ? applySelect(item, state.selectStr) : { ...item };
          const wrapped = wrapDoc(Model, selected);
          for (const p of state.populates) {
            await wrapped.populate(p.field, p.selectStr);
          }
          results.push(state.isLean ? wrapped.toObject() : wrapped);
        }
        return results;
      },
      then(resolve, reject) {
        return this.exec().then(resolve, reject);
      },
    };

    return query;
  }

  let seq = 0;
  function nextCreatedAt() {
    seq += 1;
    return new Date(1700000000000 + seq * 1000);
  }

  function installModelMocks(Model, defaultsFn, uniqueCheckFn) {
    mock.method(Model, "find", (filter = {}) => makeQuery(Model, filter));
    mock.method(Model, "findOne", (filter = {}) => makeQuery(Model, filter, { single: true }));
    mock.method(Model, "findById", (id) => makeQuery(Model, { _id: id }, { single: true }));
    mock.method(Model, "exists", async (filter = {}) => {
      const found = collections.get(Model).find((d) => matchesFilter(d, filter));
      return found ? { _id: found._id } : null;
    });
    mock.method(Model, "countDocuments", async (filter = {}) => {
      return collections.get(Model).filter((d) => matchesFilter(d, filter)).length;
    });
    mock.method(Model, "create", async (payload) => {
      const now = nextCreatedAt();
      const doc = {
        _id: payload._id || new mongoose.Types.ObjectId(),
        ...defaultsFn(payload),
        createdAt: payload.createdAt || now,
        updatedAt: payload.updatedAt || now,
      };
      if (uniqueCheckFn) {
        uniqueCheckFn(collections.get(Model), doc);
      }
      collections.get(Model).push(doc);
      return wrapDoc(Model, doc);
    });
    mock.method(Model, "insertMany", async (docs) => {
      const inserted = [];
      for (const payload of docs) {
        inserted.push(await Model.create(payload));
      }
      return inserted;
    });
    mock.method(Model, "findOneAndDelete", async (filter = {}) => {
      const list = collections.get(Model);
      const idx = list.findIndex((d) => matchesFilter(d, filter));
      if (idx === -1) return null;
      const [removed] = list.splice(idx, 1);
      return wrapDoc(Model, removed);
    });
    mock.method(Model, "findOneAndUpdate", async (filter = {}, update = {}) => {
      const list = collections.get(Model);
      const idx = list.findIndex((d) => matchesFilter(d, filter));
      if (idx === -1) return null;
      list[idx] = applyUpdate(list[idx], update);
      return wrapDoc(Model, list[idx]);
    });
    mock.method(Model, "findByIdAndUpdate", async (id, update = {}) => {
      const list = collections.get(Model);
      const idx = list.findIndex((d) => toIdString(d._id) === toIdString(id));
      if (idx === -1) return null;
      list[idx] = applyUpdate(list[idx], update);
      return wrapDoc(Model, list[idx]);
    });
    mock.method(Model, "updateMany", async (filter = {}, update = {}) => {
      const list = collections.get(Model);
      let modifiedCount = 0;
      for (let i = 0; i < list.length; i += 1) {
        if (matchesFilter(list[i], filter)) {
          list[i] = applyUpdate(list[i], update);
          modifiedCount += 1;
        }
      }
      return { modifiedCount };
    });
    mock.method(Model, "deleteMany", async (filter = {}) => {
      const list = collections.get(Model);
      const remaining = list.filter((d) => !matchesFilter(d, filter));
      const deletedCount = list.length - remaining.length;
      collections.set(Model, remaining);
      return { deletedCount };
    });
  }

  installModelMocks(User, (p) => ({
    username: p.username?.toLowerCase(),
    email: p.email?.toLowerCase(),
    password: p.password || "hashed",
    name: p.name,
    avatarUrl: p.avatarUrl || "",
    bio: p.bio || "",
    followersCount: p.followersCount ?? 0,
    followingCount: p.followingCount ?? 0,
    refreshToken: p.refreshToken ?? null,
  }));

  installModelMocks(Post, (p) => ({
    authorId: p.authorId,
    content: p.content || "",
    media: p.media || [],
    tags: p.tags || [],
    likeCount: p.likeCount ?? 0,
    commentCount: p.commentCount ?? 0,
  }));

  installModelMocks(Comment, (p) => ({
    postId: p.postId,
    authorId: p.authorId,
    content: p.content,
    parentCommentId: p.parentCommentId ?? null,
    likeCount: p.likeCount ?? 0,
  }));

  installModelMocks(
    Like,
    (p) => ({
      userId: p.userId,
      targetType: p.targetType,
      targetId: p.targetId,
    }),
    (list, doc) => {
      const dup = list.find(
        (d) =>
          toIdString(d.userId) === toIdString(doc.userId) &&
          d.targetType === doc.targetType &&
          toIdString(d.targetId) === toIdString(doc.targetId)
      );
      if (dup) {
        const err = new Error("Duplicate key");
        err.code = 11000;
        throw err;
      }
    }
  );

  installModelMocks(
    Follow,
    (p) => ({
      followerId: p.followerId,
      followeeId: p.followeeId,
    }),
    (list, doc) => {
      const dup = list.find(
        (d) =>
          toIdString(d.followerId) === toIdString(doc.followerId) &&
          toIdString(d.followeeId) === toIdString(doc.followeeId)
      );
      if (dup) {
        const err = new Error("Duplicate key");
        err.code = 11000;
        throw err;
      }
    }
  );

  installModelMocks(Notification, (p) => ({
    userId: p.userId,
    type: p.type,
    initiatorId: p.initiatorId,
    targetId: p.targetId ?? null,
    read: p.read ?? false,
  }));

  installModelMocks(Bookmark, (p) => ({
    userId: p.userId,
    postId: p.postId,
  }));

  return {
    collections,
    clear() {
      for (const list of collections.values()) {
        list.length = 0;
      }
    },
    restore() {
      mock.restoreAll();
    },
  };
}

