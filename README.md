cd ~/Documents/golf-front-end.nosync
cd docker/app
docker compose up
cd ../../
npm run dev - start vite server
http://localhost:5173/
npx vitest --coverage - have unit tests run automatically and produce coverage report

playwright gui
npx playwright test --ui
