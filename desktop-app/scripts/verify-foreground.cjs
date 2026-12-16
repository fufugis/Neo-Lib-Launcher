// Run with the same isolated 109-game fixture used to verify Rest.
process.env.NEOLIB_FOREGROUND = '1';
require('./verify-background-work.cjs');
