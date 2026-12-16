process.env.NEOLIB_SAVED_SIZES='1';
process.env.NEOLIB_INTERACTIONS='1';
process.argv[2]='1200';
process.argv[3]='latency';
require('./verify-library-performance.cjs');
