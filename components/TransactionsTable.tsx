'use client'

import React, { useMemo } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  createColumnHelper,
  SortingState,
  ColumnFiltersState,
} from '@tanstack/react-table'
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react'

interface Transaction {
  id: string
  merchant_name: string
  description: string
  date: string
  amount: number
  merchant_logo?: string
  account_id: string
  plaid_transaction_id: string
  transaction_type?: string
  pending?: boolean
  payment_channel?: string
  plaid_accounts?: {
    account_name: string
    plaid_institutions?: {
      logo: string
    }
  }
}

interface TransactionsTableProps {
  transactions: Transaction[]
  colorSystem: any
  isDarkMode: boolean
  onRowClick?: (transaction: Transaction) => void
}

const columnHelper = createColumnHelper<Transaction>()

export default function TransactionsTable({ transactions, colorSystem, isDarkMode, onRowClick }: TransactionsTableProps) {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  const columns = useMemo(
    () => [
      columnHelper.accessor('merchant_name', {
        id: 'merchant',
        header: 'Merchant',
        cell: (info) => (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', pointerEvents: 'none' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              background: isDarkMode ? '#374151' : '#f3f4f6'
            }}>
              {info.row.original.merchant_logo ? (
                <img
                  src={info.row.original.merchant_logo}
                  alt={info.getValue() || 'Merchant'}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    borderRadius: '6px'
                  }}
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none'
                  }}
                />
              ) : (
                <div style={{
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  background: colorSystem.accentGold
                }} />
              )}
            </div>
            <div>
              <div style={{
                fontWeight: '500',
                color: colorSystem.textPrimary,
                fontSize: '14px',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                {info.getValue() || info.row.original.description}
              </div>
              {info.getValue() && info.row.original.description !== info.getValue() && (
                <div style={{
                  fontSize: '12px',
                  color: colorSystem.textSecondary,
                  marginTop: '2px',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>
                  {info.row.original.description}
                </div>
              )}
            </div>
          </div>
        ),
        minSize: 200,
      }),
      columnHelper.accessor('plaid_accounts.account_name', {
        id: 'account',
        header: 'Account',
        cell: (info) => (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', pointerEvents: 'none' }}>
            {info.row.original.plaid_accounts?.plaid_institutions?.logo ? (
              <img
                src={
                  info.row.original.plaid_accounts.plaid_institutions.logo.startsWith('data:')
                    ? info.row.original.plaid_accounts.plaid_institutions.logo
                    : `data:image/png;base64,${info.row.original.plaid_accounts.plaid_institutions.logo}`
                }
                alt="Institution logo"
                style={{
                  width: '16px',
                  height: '16px',
                  borderRadius: '3px',
                  objectFit: 'contain'
                }}
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none'
                }}
              />
            ) : null}
            <span style={{
              fontSize: '13px',
              color: colorSystem.textPrimary,
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>
              {info.getValue()}
            </span>
          </div>
        ),
        minSize: 150,
      }),
      columnHelper.accessor('date', {
        header: 'Date',
        cell: (info) => (
          <span style={{
            fontSize: '13px',
            color: colorSystem.textPrimary,
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
            pointerEvents: 'none'
          }}>
            {formatDate(info.getValue())}
          </span>
        ),
        minSize: 100,
      }),
      columnHelper.accessor('amount', {
        header: 'Amount',
        cell: (info) => (
          <div style={{ textAlign: 'right', pointerEvents: 'none' }}>
            <span style={{
              fontSize: '14px',
              fontWeight: '600',
              color: info.getValue() < 0 ? colorSystem.success.text : colorSystem.error.text,
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>
              {info.getValue() < 0 ? '+' : ''}{formatCurrency(Math.abs(info.getValue()))}
            </span>
            {info.row.original.pending && (
              <div style={{
                marginTop: '2px',
                fontSize: '10px',
                padding: '1px 4px',
                backgroundColor: colorSystem.accentGoldLight,
                color: colorSystem.colors.darkGray,
                borderRadius: '3px',
                display: 'inline-block'
              }}>
                PENDING
              </div>
            )}
          </div>
        ),
        minSize: 120,
      }),
    ],
    [colorSystem, isDarkMode]
  )

  const table = useReactTable({
    data: transactions,
    columns,
    state: {
      sorting,
      columnFilters,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 50,
      },
    },
  })

  const getSortIcon = (isSorted: false | 'asc' | 'desc') => {
    if (isSorted === 'asc') {
      return <ChevronUp size={14} />
    }
    if (isSorted === 'desc') {
      return <ChevronDown size={14} />
    }
    return <ChevronsUpDown size={14} style={{ opacity: 0.5 }} />
  }

  return (
    <div style={{
      background: isDarkMode ? '#1f2937' : '#ffffff',
      borderRadius: '12px',
      border: `1px solid ${isDarkMode ? '#374151' : '#e5e7eb'}`,
      overflow: 'hidden',
      boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)'
    }}>
      {/* Table */}
      <div style={{ overflow: 'auto' }}>
        <table style={{
          width: '100%',
          borderCollapse: 'collapse',
          fontSize: '13px',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
        }}>
          <thead>
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <th
                    key={header.id}
                    style={{
                      background: isDarkMode ? '#374151' : '#f9fafb',
                      borderBottom: `1px solid ${isDarkMode ? '#4b5563' : '#e5e7eb'}`,
                      padding: '12px 16px',
                      textAlign: 'left',
                      fontWeight: '600',
                      fontSize: '12px',
                      color: colorSystem.textSecondary,
                      cursor: header.column.getCanSort() ? 'pointer' : 'default',
                      userSelect: 'none',
                      position: 'sticky',
                      top: 0,
                      zIndex: 10,
                      minWidth: header.column.columnDef.minSize,
                    }}
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      justifyContent: header.id === 'amount' ? 'flex-end' : 'flex-start'
                    }}>
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getCanSort() && (
                        <span style={{ color: colorSystem.textSecondary }}>
                          {getSortIcon(header.column.getIsSorted())}
                        </span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row, index) => (
              <tr
                key={row.id}
                style={{
                  borderBottom: index !== table.getRowModel().rows.length - 1
                    ? `1px solid ${isDarkMode ? '#374151' : '#f3f4f6'}`
                    : 'none',
                  cursor: 'pointer',
                  transition: 'background-color 0.15s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = isDarkMode ? '#374151' : '#f9fafb'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent'
                }}
              >
                {row.getVisibleCells().map(cell => (
                  <td
                    key={cell.id}
                    style={{
                      padding: '12px 16px',
                      borderRight: `1px solid ${isDarkMode ? '#374151' : '#f3f4f6'}`,
                      verticalAlign: 'middle',
                      cursor: 'pointer'
                    }}
                    onClick={(e) => {
                      onRowClick?.(row.original)
                    }}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {table.getPageCount() > 1 && (
        <div style={{
          padding: '12px 16px',
          borderTop: `1px solid ${isDarkMode ? '#374151' : '#e5e7eb'}`,
          background: isDarkMode ? '#374151' : '#f9fafb',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{
            fontSize: '12px',
            color: colorSystem.textSecondary,
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}>
            Showing {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1} to{' '}
            {Math.min((table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize, table.getFilteredRowModel().rows.length)} of{' '}
            {table.getFilteredRowModel().rows.length} transactions
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                borderRadius: '6px',
                border: `1px solid ${isDarkMode ? '#4b5563' : '#d1d5db'}`,
                background: isDarkMode ? '#4b5563' : '#ffffff',
                color: colorSystem.textPrimary,
                cursor: table.getCanPreviousPage() ? 'pointer' : 'not-allowed',
                opacity: table.getCanPreviousPage() ? 1 : 0.5,
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}
            >
              Previous
            </button>
            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                borderRadius: '6px',
                border: `1px solid ${isDarkMode ? '#4b5563' : '#d1d5db'}`,
                background: isDarkMode ? '#4b5563' : '#ffffff',
                color: colorSystem.textPrimary,
                cursor: table.getCanNextPage() ? 'pointer' : 'not-allowed',
                opacity: table.getCanNextPage() ? 1 : 0.5,
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}