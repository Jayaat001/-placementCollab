// Generic admin CRUD handlers: GET / (paginated + q), POST /, PUT /:id, DELETE /:id
const { ok, paginated, fail, ApiError, parsePagination } = require("./response");
const { idOr404, searchRegex } = require("./helpers");

/**
 * @param {object} cfg
 * @param {import("mongoose").Model} cfg.Model
 * @param {string} cfg.name            Human name used in messages
 * @param {string[]} cfg.fields        Writable fields
 * @param {string[]} cfg.searchFields  Fields matched by `q`
 * @param {object} [cfg.sort]
 * @param {(query) => object|Promise<object>} [cfg.listFilter]  Extra filters from the query string
 * @param {[string,string]} [cfg.populate]
 * @param {(data, existing) => Promise<void>} [cfg.prepare]  Normalise/validate; throw ApiError for 400s
 * @param {(items) => Promise<object[]>} [cfg.decorate]       Add computed fields to lean docs
 * @param {(doc) => Promise<string|null>} [cfg.blockDelete]  Return a message to refuse deletion (400)
 * @param {(doc) => Promise<void>} [cfg.afterDelete]         Cascade
 */
const makeCrud = (cfg) => {
  const { Model, name, fields, searchFields, sort = { createdAt: -1, _id: -1 } } = cfg;
  const decorate = cfg.decorate || (async (items) => items);

  const pick = (body = {}) => {
    const data = {};
    for (const f of fields) if (body[f] !== undefined) data[f] = body[f];
    return data;
  };

  const loadOne = async (id) => {
    let q = Model.findById(id);
    if (cfg.populate) q = q.populate(...cfg.populate);
    const doc = await q.lean();
    const [decorated] = await decorate([doc]);
    return decorated;
  };

  const list = async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { ...(cfg.listFilter ? await cfg.listFilter(req.query) : {}) };
    if (req.query.q && String(req.query.q).trim()) {
      const rx = searchRegex(req.query.q);
      filter.$or = searchFields.map((f) => ({ [f]: rx }));
    }
    let q = Model.find(filter).sort(sort).skip(skip).limit(limit);
    if (cfg.populate) q = q.populate(...cfg.populate);
    const [total, items] = await Promise.all([Model.countDocuments(filter), q.lean()]);
    return paginated(res, await decorate(items), { total, page, limit });
  };

  const create = async (req, res) => {
    const data = pick(req.body);
    if (cfg.prepare) await cfg.prepare(data, null);
    const doc = await Model.create(data);
    return ok(res, await loadOne(doc._id), { status: 201, message: `${name} created` });
  };

  const update = async (req, res) => {
    const doc = await Model.findById(idOr404(req.params.id, name));
    if (!doc) return fail(res, 404, `${name} not found`);
    const data = pick(req.body);
    if (cfg.prepare) await cfg.prepare(data, doc);
    doc.set(data);
    await doc.save();
    return ok(res, await loadOne(doc._id), { message: `${name} updated` });
  };

  const remove = async (req, res) => {
    const doc = await Model.findById(idOr404(req.params.id, name));
    if (!doc) return fail(res, 404, `${name} not found`);
    if (cfg.blockDelete) {
      const reason = await cfg.blockDelete(doc);
      if (reason) return fail(res, 400, reason);
    }
    await doc.deleteOne();
    if (cfg.afterDelete) await cfg.afterDelete(doc);
    return ok(res, null, { message: `${name} deleted` });
  };

  return { list, create, update, remove };
};

// Throws a 400 unless the referenced document exists
const assertRef = async (Model, id, field, label) => {
  if (id === undefined) return;
  if (!/^[a-f\d]{24}$/i.test(String(id)) || !(await Model.exists({ _id: id }))) {
    throw new ApiError(400, `${label} not found`, { [field]: `A valid ${label.toLowerCase()} is required` });
  }
};

module.exports = { makeCrud, assertRef };
