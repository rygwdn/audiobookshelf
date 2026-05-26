/**
 * @typedef MigrationContext
 * @property {import('sequelize').QueryInterface} queryInterface - a Sequelize QueryInterface object.
 * @property {import('../Logger')} logger - a Logger object.
 *
 * @typedef MigrationOptions
 * @property {MigrationContext} context - an object containing the migration context.
 */

const migrationVersion = '2.36.0'
const migrationName = `${migrationVersion}-add-podcast-seasons`
const loggerPrefix = `[${migrationVersion} migration]`

/**
 * This migration adds the podcastSeasons table for storing named season metadata
 * associated with podcast episodes.
 *
 * @param {MigrationOptions} options - an object containing the migration context.
 * @returns {Promise<void>} - A promise that resolves when the migration is complete.
 */
async function up({ context: { queryInterface, logger } }) {
  logger.info(`${loggerPrefix} UPGRADE BEGIN: ${migrationName}`)

  const tableExists = await queryInterface.tableExists('podcastSeasons')
  if (!tableExists) {
    logger.info(`${loggerPrefix} Creating podcastSeasons table`)
    await queryInterface.createTable('podcastSeasons', {
      id: {
        type: queryInterface.sequelize.Sequelize.DataTypes.UUID,
        defaultValue: queryInterface.sequelize.Sequelize.DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      podcastId: {
        type: queryInterface.sequelize.Sequelize.DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'podcasts',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      seasonNumber: {
        type: queryInterface.sequelize.Sequelize.DataTypes.STRING,
        allowNull: false
      },
      name: {
        type: queryInterface.sequelize.Sequelize.DataTypes.STRING,
        allowNull: true
      },
      description: {
        type: queryInterface.sequelize.Sequelize.DataTypes.TEXT,
        allowNull: true
      },
      imageURL: {
        type: queryInterface.sequelize.Sequelize.DataTypes.STRING,
        allowNull: true
      },
      createdAt: {
        type: queryInterface.sequelize.Sequelize.DataTypes.DATE,
        allowNull: false
      },
      updatedAt: {
        type: queryInterface.sequelize.Sequelize.DataTypes.DATE,
        allowNull: false
      }
    })

    await queryInterface.addIndex('podcastSeasons', ['podcastId', 'seasonNumber'], {
      unique: true,
      name: 'unique_season_number_per_podcast'
    })

    await queryInterface.addIndex('podcastSeasons', ['podcastId'], {
      name: 'podcastSeasons_podcastId'
    })
  } else {
    logger.info(`${loggerPrefix} podcastSeasons table already exists`)
  }

  logger.info(`${loggerPrefix} UPGRADE END: ${migrationName}`)
}

/**
 * @param {MigrationOptions} options - an object containing the migration context.
 * @returns {Promise<void>} - A promise that resolves when the migration is complete.
 */
async function down({ context: { queryInterface, logger } }) {
  logger.info(`${loggerPrefix} DOWNGRADE BEGIN: ${migrationName}`)

  const tableExists = await queryInterface.tableExists('podcastSeasons')
  if (tableExists) {
    logger.info(`${loggerPrefix} Dropping podcastSeasons table`)
    await queryInterface.dropTable('podcastSeasons')
  } else {
    logger.info(`${loggerPrefix} podcastSeasons table does not exist`)
  }

  logger.info(`${loggerPrefix} DOWNGRADE END: ${migrationName}`)
}

module.exports = { up, down }
