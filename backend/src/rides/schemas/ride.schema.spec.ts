import { RideSchema } from './ride.schema';

// Use `any` when calling .path() to avoid TS2589
// "type instantiation excessively deep" from mongoose v9 generic overloads.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const schema: any = RideSchema;

describe('RideSchema — 2dsphere index declaration', () => {
  it('declares a 2dsphere index on the location field', () => {
    const indexes = RideSchema.indexes();
    // indexes() returns an array of [fields, options] tuples
    const has2dsphere = indexes.some(([fields]) => {
      return (fields as Record<string, unknown>)['location'] === '2dsphere';
    });
    expect(has2dsphere).toBe(true);
  });

  it('location index appears exactly once', () => {
    const indexes = RideSchema.indexes();
    const locationIndexes = indexes.filter(([fields]) => {
      return (fields as Record<string, unknown>)['location'] === '2dsphere';
    });
    expect(locationIndexes.length).toBe(1);
  });

  it('schema resolves a path for location.coordinates (GeoJSON coordinates field exists)', () => {
    // GeoPoint is a plain class (not @Schema-decorated), so Mongoose registers
    // nested sub-paths as Mixed — that is expected behavior for an inline class.
    // What matters is that the path exists (not undefined) and the 2dsphere
    // index is on location (verified above).
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    const coordPath = schema.path('location.coordinates');
    expect(coordPath).toBeDefined();
  });

  it('schema resolves a path for location.type (GeoJSON type field exists)', () => {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    const typePath = schema.path('location.type');
    expect(typePath).toBeDefined();
  });

  it('index definition uses the key "location" with value "2dsphere"', () => {
    const indexes = RideSchema.indexes();
    const locationIndex = indexes.find(([fields]) => {
      return (fields as Record<string, unknown>)['location'] === '2dsphere';
    });
    expect(locationIndex).toBeDefined();
    // Confirm exact index spec shape
    expect((locationIndex![0] as Record<string, unknown>)['location']).toBe(
      '2dsphere',
    );
  });
});
