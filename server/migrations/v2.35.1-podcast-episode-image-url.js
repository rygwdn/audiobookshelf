const migrationName = 'v2.35.1-podcast-episode-image-url'
const loggerPrefix = `[${migrationName}]`

async function up({ context: { queryInterface, logger } }) {
  logger.info(`${loggerPrefix} UPGRADE BEGIN`)
  const tableDescription = await queryInterface.describeTable('podcastEpisodes')
  if (!tableDescription.imageURL) {
    await queryInterface.addColumn('podcastEpisodes', 'imageURL', {
      type: queryInterface.sequelize.Sequelize.DataTypes.STRING,
      defaultValue: null,
      allowNull: true
    })
    logger.info(`${loggerPrefix} Added imageURL column`)
  } else {
    logger.info(`${loggerPrefix} imageURL column already exists`)
  }
  logger.info(`${loggerPrefix} UPGRADE END`)
}

async function down({ context: { queryInterface, logger } }) {
  logger.info(`${loggerPrefix} DOWNGRADE BEGIN`)
  const tableDescription = await queryInterface.describeTable('podcastEpisodes')
  if (tableDescription.imageURL) {
    await queryInterface.removeColumn('podcastEpisodes', 'imageURL')
    logger.info(`${loggerPrefix} Removed imageURL column`)
  }
  logger.info(`${loggerPrefix} DOWNGRADE END`)
}

module.exports = { up, down }
