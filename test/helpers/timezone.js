/**
 * Runs the callback with the process in the given IANA timezone. Node reads TZ on each change, and ava runs
 * synchronous tests one at a time, so the zone holds for the whole callback.
 */
module.exports = function inTimezone(timezone, callback) {
    const original = process.env.TZ;
    process.env.TZ = timezone;

    try {
        callback();
    } finally {
        if ( original === undefined ) {
            delete process.env.TZ;
        } else {
            process.env.TZ = original;
        }
    }
};
