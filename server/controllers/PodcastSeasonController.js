const { Request, Response, NextFunction } = require('express')
const { Op } = require('sequelize')
const Logger = require('../Logger')
const SocketAuthority = require('../SocketAuthority')
const Database = require('../Database')

/**
 * @typedef RequestUserObject
 * @property {import('../models/User')} user
 *
 * @typedef {Request & RequestUserObject} RequestWithUser
 *
 * @typedef RequestEntityObject
 * @property {import('../models/LibraryItem')} libraryItem
 * @property {import('../models/PodcastSeason')} podcastSeason
 *
 * @typedef {RequestWithUser & RequestEntityObject} PodcastSeasonControllerRequest
 */

class PodcastSeasonController {
  constructor() {}

  /**
   * GET /api/podcasts/:id/seasons
   *
   * @param {PodcastSeasonControllerRequest} req
   * @param {Response} res
   */
  async getSeasons(req, res) {
    const podcastId = req.libraryItem.media.id

    const seasons = await Database.podcastSeasonModel.findAll({
      where: { podcastId },
      order: [['seasonNumber', 'ASC']]
    })

    // Get episode counts per season number
    const episodeCounts = {}
    for (const ep of req.libraryItem.media.podcastEpisodes) {
      if (ep.season) {
        episodeCounts[ep.season] = (episodeCounts[ep.season] || 0) + 1
      }
    }

    const seasonsJSON = seasons.map((s) => ({
      ...s.toJSON(),
      episodeCount: episodeCounts[s.seasonNumber] || 0
    }))

    res.json({ seasons: seasonsJSON })
  }

  /**
   * POST /api/podcasts/:id/seasons
   *
   * Body: { seasonNumber, name?, description?, imageURL? }
   * OR:   { autoGenerate: true }
   *
   * @param {PodcastSeasonControllerRequest} req
   * @param {Response} res
   */
  async createSeason(req, res) {
    if (!req.user.isAdminOrUp) {
      Logger.warn(`[PodcastSeasonController] Non-admin user "${req.user.username}" attempted to create season`)
      return res.sendStatus(403)
    }

    const podcastId = req.libraryItem.media.id

    if (req.body.autoGenerate) {
      // Collect distinct season values from episodes
      const distinctSeasons = [
        ...new Set(req.libraryItem.media.podcastEpisodes.map((ep) => ep.season).filter(Boolean))
      ]

      const existingSeasons = await Database.podcastSeasonModel.findAll({
        where: { podcastId, seasonNumber: { [Op.in]: distinctSeasons } }
      })
      const existingNumbers = new Set(existingSeasons.map((s) => s.seasonNumber))

      const toCreate = distinctSeasons.filter((n) => !existingNumbers.has(n)).map((seasonNumber) => ({ podcastId, seasonNumber }))

      if (!toCreate.length) {
        return res.json({ seasons: existingSeasons.map((s) => s.toJSON()) })
      }

      const created = await Database.podcastSeasonModel.bulkCreate(toCreate)
      const allSeasons = [...existingSeasons, ...created]
      allSeasons.sort((a, b) => a.seasonNumber.localeCompare(b.seasonNumber, undefined, { numeric: true }))

      SocketAuthority.emitter('podcast_season_added', { podcastId, seasons: allSeasons.map((s) => s.toJSON()) })
      return res.json({ seasons: allSeasons.map((s) => s.toJSON()) })
    }

    // Single season creation
    const { seasonNumber, name, description, imageURL } = req.body
    if (!seasonNumber || typeof seasonNumber !== 'string') {
      return res.status(400).send('seasonNumber is required and must be a string')
    }

    const existing = await Database.podcastSeasonModel.getBySeasonNumberAndPodcast(seasonNumber, podcastId)
    if (existing) {
      return res.status(409).send('A season with that number already exists for this podcast')
    }

    const season = await Database.podcastSeasonModel.create({
      podcastId,
      seasonNumber,
      name: name || null,
      description: description || null,
      imageURL: imageURL || null
    })

    SocketAuthority.emitter('podcast_season_added', { podcastId, season: season.toJSON() })
    res.status(201).json(season.toJSON())
  }

  /**
   * PATCH /api/podcasts/:id/seasons/:seasonId
   *
   * @param {PodcastSeasonControllerRequest} req
   * @param {Response} res
   */
  async updateSeason(req, res) {
    if (!req.user.canUpdate) {
      Logger.warn(`[PodcastSeasonController] User "${req.user.username}" attempted to update without permission`)
      return res.sendStatus(403)
    }

    const keysToUpdate = ['name', 'description', 'imageURL']
    const payload = {}
    for (const key of keysToUpdate) {
      if (req.body[key] !== undefined && (typeof req.body[key] === 'string' || req.body[key] === null)) {
        payload[key] = req.body[key] || null
      }
    }

    if (!Object.keys(payload).length) {
      return res.status(400).send('No valid fields to update')
    }

    req.podcastSeason.set(payload)
    if (req.podcastSeason.changed()) {
      await req.podcastSeason.save()
      SocketAuthority.emitter('podcast_season_updated', req.podcastSeason.toJSON())
    }

    res.json(req.podcastSeason.toJSON())
  }

  /**
   * DELETE /api/podcasts/:id/seasons/:seasonId
   *
   * Episodes keep their season field value; only the named season record is removed.
   *
   * @param {PodcastSeasonControllerRequest} req
   * @param {Response} res
   */
  async deleteSeason(req, res) {
    if (!req.user.canDelete) {
      Logger.warn(`[PodcastSeasonController] User "${req.user.username}" attempted to delete without permission`)
      return res.sendStatus(403)
    }

    const seasonJSON = req.podcastSeason.toJSON()
    await req.podcastSeason.destroy()

    SocketAuthority.emitter('podcast_season_removed', seasonJSON)
    res.sendStatus(200)
  }

  /**
   * Middleware: loads req.podcastSeason and verifies it belongs to the podcast.
   *
   * @param {PodcastSeasonControllerRequest} req
   * @param {Response} res
   * @param {NextFunction} next
   */
  async seasonMiddleware(req, res, next) {
    const season = await Database.podcastSeasonModel.findByPk(req.params.seasonId)
    if (!season) return res.sendStatus(404)

    if (season.podcastId !== req.libraryItem.media.id) {
      Logger.warn(`[PodcastSeasonController] Season "${season.id}" does not belong to podcast "${req.libraryItem.media.id}"`)
      return res.sendStatus(403)
    }

    req.podcastSeason = season
    next()
  }
}

module.exports = new PodcastSeasonController()
