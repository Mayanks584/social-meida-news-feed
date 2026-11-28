/**
 * Atomically decrements a numeric counter field without allowing it to drop below zero.
 */
export async function decrementCounter(Model, id, field, amount = 1) {
  const updated = await Model.findOneAndUpdate(
    { _id: id, [field]: { $gte: amount } },
    { $inc: { [field]: -amount } },
    { returnDocument: "after" }
  );

  if (updated) {
    return updated;
  }

  return await Model.findByIdAndUpdate(
    id,
    { $set: { [field]: 0 } },
    { returnDocument: "after" }
  );
}

