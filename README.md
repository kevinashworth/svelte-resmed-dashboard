# ResMed Sleep Data Dashboard

This is a simple personal project. I built a web app to view my `myAir` data in a new way, hoping to see my data over a variety of timespans. At the same time, I wanted to learn more about the latest version of `Svelte`, and decided to build an app of some potential usefulness to me. [nextjs-resmed-dashboard](https://github.com/kevinashworth/nextjs-resmed-dashboard) is the same app built with Next.js, so the two frameworks can be compared side by side.

Feel free to use this for yourself. You just need your own myAir data and a Supabase project. Each month of myAir data is a POST network request to a URL ending in `/graphql`: open your browser’s dev tools, copy the response, and run `./scripts/update-data.sh` to save it to `data/monthlySleepRecords`. Then `npm run db:seed` loads it into Supabase. [DEVELOPMENT.md](DEVELOPMENT.md) has the details.

The app is server-rendered on Vercel and needs a sign-in. A frozen copy of the earlier static version is still at [myair-resmed-dashboard.s3-website-us-west-2.amazonaws.com](http://myair-resmed-dashboard.s3-website-us-west-2.amazonaws.com/).
