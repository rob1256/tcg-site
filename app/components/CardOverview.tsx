import { Card } from "@tcgdex/sdk";
import React from "react";

interface CardOverviewProps {
  cardDetails: Card;
}

const CardOverview = ({ cardDetails }: CardOverviewProps) => {
  return <h1>{cardDetails.name}</h1>;
};

export default CardOverview;
