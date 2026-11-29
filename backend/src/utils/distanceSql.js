// Great-circle distance in meters using standard PostgreSQL math functions.
export function distanceMetersSql(alias) {
  return `(6371000.0 * 2 * asin(sqrt(LEAST(1.0,
    power(sin(radians(${alias}.latitude - $1::double precision) / 2), 2) +
    cos(radians($1::double precision)) * cos(radians(${alias}.latitude)) *
    power(sin(radians(${alias}.longitude - $2::double precision) / 2), 2)
  ))))`;
}
