import { Query } from "@tcgdex/sdk";

import tcgdex from "./lib/tcgdex/sdk";
import CardOverview from "./components/CardOverview";

const getPage = async (page: number, itemsPerPage: number = 50) => {
  const query = Query.create().paginate(page, itemsPerPage).sort("name", "ASC");

  return tcgdex.card.list(query);
};

const Home = async () => {
  const page1 = await getPage(1);
  const cards = await Promise.all(page1.map((card) => card.getCard()));

  return (
    <>
      <h1>Home</h1>
      {cards.map(
        (card) => card && <CardOverview key={card.id} cardDetails={card} />,
      )}
    </>
  );
};

export default Home;
