import { tool } from "@langchain/core/tools";
import { z } from "zod";

const calculateBudget = tool(
  async ({ projectName, estimatedCost, contingencyPercentage }) => {
    const contingencyAmount = (estimatedCost * contingencyPercentage) / 100;
    const totalBudget = estimatedCost + contingencyAmount;

    return `The total budget for project "${projectName}" is $${totalBudget.toFixed(2)}.`;
  },
  {
    name: "calculateBudget",
    description:
      "Calculate the budget for a project using the estimated cost and contingency percentage.",
    schema: z.object({
      projectName: z
        .string()
        .describe("The name of the project for which to calculate the budget."),
      estimatedCost: z.number().describe("The estimated cost of the project."),
      contingencyPercentage: z
        .number()
        .describe("The percentage of contingency to be added to the estimated cost."),
    }),
  }
);

export { calculateBudget };
