import { upcomingMatchesService } from "../services/upcomingMatches.service.js";

export async function upcomingMatchesController(req, res) {
    try {
        const upcomingMatches = await upcomingMatchesService();
        if (!upcomingMatches) throw new Error('Wystąpił błąd podczas pobierania zbliżających się meczów.');
        return res.status(200).json(upcomingMatches);
    } catch (error) {
        res.status(500).json({error: error.message});
    }
}