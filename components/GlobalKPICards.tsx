'use client'

import { useMemo } from 'react'
import { useDashboardStore } from '@/lib/store'
import { filterData } from '@/lib/data-processor'
import { Users, Calendar } from 'lucide-react'
import { formatIndianNumber } from '@/lib/utils'

export function GlobalKPICards() {
  const { data, filters, currency } = useDashboardStore()

  const kpiData = useMemo(() => {
    if (!data) return null

    const targetSegmentType =
      filters.segmentType || Object.keys(data.dimensions.segments)[0] || null

    if (!targetSegmentType) {
      return null
    }

    const dataset =
      filters.dataType === 'value'
        ? data.data.value.geography_segment_matrix
        : data.data.volume.geography_segment_matrix

    // Same pipeline as charts: respects geography mapping, excludes "Total" row unless selected
    const globalRecords = filterData(
      dataset,
      filters,
      data.dimensions.geographies.countries
    )

    if (globalRecords.length === 0) {
      return null
    }

    const startYear = data.metadata.base_year || data.metadata.start_year
    const endYear = data.metadata.forecast_year

    let poolStart = 0
    let poolEnd = 0

    globalRecords.forEach((record) => {
      poolStart += record.time_series[startYear] || 0
      poolEnd += record.time_series[endYear] || 0
    })

    const selectedCurrency = currency || data.metadata.currency || 'USD'
    const isINR = selectedCurrency === 'INR'
    const unit =
      filters.dataType === 'value'
        ? data.metadata.value_unit || 'Million'
        : data.metadata.volume_unit || 'Units'

    const isPatientPool = unit === 'Individuals'

    const dataTypeLabel = isPatientPool
      ? 'Patient Pool'
      : filters.dataType === 'value'
        ? 'Market Size'
        : 'Market Volume'

    const marketName = data.metadata.market_name || 'Market'
    const defaultGeography = data.dimensions.geographies.global?.[0] || 'India'

    const selectedGeographies =
      filters.geographies.length > 0 ? filters.geographies : []

    const geographyLabel =
      selectedGeographies.length === 0
        ? `${defaultGeography} ${marketName}`
        : selectedGeographies.length === 1
          ? `${selectedGeographies[0]} ${marketName}`
          : `${selectedGeographies.length} Geographies ${marketName}`

    return {
      poolStart,
      poolEnd,
      startYear,
      endYear,
      currency: selectedCurrency,
      unit: isINR ? '' : unit || 'Million',
      dataTypeLabel,
      geographyLabel,
      segmentTypeLabel: targetSegmentType || 'All Segments',
      dataType: filters.dataType,
      isINR,
      isPatientPool,
    }
  }, [data, filters, currency])

  const formatValue = (value: number) => {
    if (!kpiData) return ''
    if (kpiData.dataType === 'value' && kpiData.isINR) {
      return `₹ ${formatIndianNumber(value)}`
    }
    if (kpiData.isPatientPool) {
      return `${value.toLocaleString('en-US', { maximumFractionDigits: 0 })} ${kpiData.unit}`
    }
    if (kpiData.dataType === 'value') {
      return `$ ${value.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${kpiData.unit}`
    }
    return `${value.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${kpiData.unit}`
  }

  if (!kpiData) return null

  return (
    <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-y border-gray-200">
      <div className="container mx-auto px-6 py-3">
        <div className="mb-3 pb-2 border-b border-gray-300">
          <p className="text-xs text-gray-700">
            <span className="font-semibold">{kpiData.dataTypeLabel}</span>
            {' for '}
            <span className="font-semibold">{kpiData.geographyLabel}</span>
            {kpiData.segmentTypeLabel && (
              <>
                {' | '}
                <span className="font-semibold">{kpiData.segmentTypeLabel}</span>
              </>
            )}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 md:gap-6 max-w-2xl">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-blue-100 rounded">
              <Users className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <p className="text-[10px] text-black uppercase tracking-wider font-semibold">
                {kpiData.dataTypeLabel} {kpiData.startYear}
              </p>
              <p className="text-base font-bold text-black leading-tight">
                {formatValue(kpiData.poolStart)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-green-100 rounded">
              <Calendar className="h-4 w-4 text-green-600" />
            </div>
            <div>
              <p className="text-[10px] text-black uppercase tracking-wider font-semibold">
                {kpiData.dataTypeLabel} {kpiData.endYear}
              </p>
              <p className="text-base font-bold text-black leading-tight">
                {formatValue(kpiData.poolEnd)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
