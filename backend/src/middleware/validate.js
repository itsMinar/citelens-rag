import { ApiError } from "../utils/ApiError.js";

/**
 * Validates request params/query/body against Zod schemas and replaces the
 * source with parsed (and possibly transformed) data.
 */
export function validate(schemas) {
  return (req, _res, next) => {
    const details = [];

    for (const source of ["params", "query", "body"]) {
      const schema = schemas[source];
      if (!schema) continue;

      const result = schema.safeParse(req[source]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            source,
            path: issue.path.join(".") || source,
            message: issue.message,
          });
        }
        continue;
      }

      if (source === "body") {
        req.body = result.data;
      } else if (source === "params") {
        req.params = result.data;
      } else {
        req.validatedQuery = result.data;
      }
    }

    if (details.length > 0) {
      return next(ApiError.badRequest("Validation failed", "VALIDATION_ERROR", details));
    }

    return next();
  };
}
