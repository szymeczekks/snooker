import { analyze } from "../services/analyze.service.js";

export async function analyzeController(req, res) {
    try {
        const { playerA, playerB, tournament, round, format, oddsA, oddsB } = req.body;
        const result = await analyze({playerA, playerB, tournament, round, format, oddsA, oddsB});
        res.json({data: result});
    } catch (error) {
        res.status(500).json({error: error.message});
    }
}