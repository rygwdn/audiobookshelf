const { DataTypes, Model } = require('sequelize')

class PodcastSeason extends Model {
  constructor(values, options) {
    super(values, options)

    /** @type {string} */
    this.id
    /** @type {string} */
    this.podcastId
    /** @type {string} */
    this.seasonNumber
    /** @type {string} */
    this.name
    /** @type {string} */
    this.description
    /** @type {string} */
    this.imageURL
    /** @type {Date} */
    this.createdAt
    /** @type {Date} */
    this.updatedAt
  }

  /**
   * @param {string} seasonNumber
   * @param {string} podcastId
   * @returns {Promise<PodcastSeason>}
   */
  static async getBySeasonNumberAndPodcast(seasonNumber, podcastId) {
    return this.findOne({ where: { seasonNumber, podcastId } })
  }

  /**
   * Find or create a PodcastSeason for the given season number and podcast.
   * When creating, sets name only if provided and no record exists yet.
   *
   * @param {string} seasonNumber
   * @param {string} podcastId
   * @param {string|null} [name]
   * @returns {Promise<PodcastSeason>}
   */
  static async findOrCreateBySeasonNumberAndPodcast(seasonNumber, podcastId, name = null) {
    const existing = await this.getBySeasonNumberAndPodcast(seasonNumber, podcastId)
    if (existing) return existing
    return this.create({
      podcastId,
      seasonNumber,
      name: name || null
    })
  }

  /**
   * Initialize model
   * @param {import('../Database').sequelize} sequelize
   */
  static init(sequelize) {
    super.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true
        },
        seasonNumber: DataTypes.STRING,
        name: DataTypes.STRING,
        description: DataTypes.TEXT,
        imageURL: DataTypes.STRING
      },
      {
        sequelize,
        modelName: 'podcastSeason',
        indexes: [
          {
            fields: ['podcastId', 'seasonNumber'],
            unique: true,
            name: 'unique_season_number_per_podcast'
          },
          {
            fields: ['podcastId']
          }
        ]
      }
    )

    const { podcast } = sequelize.models
    podcast.hasMany(PodcastSeason, { onDelete: 'CASCADE' })
    PodcastSeason.belongsTo(podcast)
  }

  toJSON() {
    return {
      id: this.id,
      podcastId: this.podcastId,
      seasonNumber: this.seasonNumber,
      name: this.name,
      description: this.description,
      imageURL: this.imageURL,
      addedAt: this.createdAt?.valueOf(),
      updatedAt: this.updatedAt?.valueOf()
    }
  }
}

module.exports = PodcastSeason
