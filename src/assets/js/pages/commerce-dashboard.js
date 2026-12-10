const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
const preciseCurrency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })
const integer = new Intl.NumberFormat("en-US")
const chartInstances = []

const setMetric = (id, value) => {
  const element = document.getElementById(id)
  if (element) element.textContent = value
}

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
})[character])

const renderOrders = (orders, status, search) => {
  const body = document.getElementById("orders-body")
  const query = search.trim().toLowerCase()
  const visibleOrders = orders.filter((order) => {
    const matchesStatus = status === "all" || order.status === status
    const matchesQuery = `${order.id} ${order.customer} ${order.email} ${order.channel}`.toLowerCase().includes(query)
    return matchesStatus && matchesQuery
  })

  setMetric("order-count", integer.format(visibleOrders.length))
  if (visibleOrders.length === 0) {
    body.innerHTML = '<tr><td colspan="5" class="table-message">No orders match your filters.</td></tr>'
    return
  }

  body.innerHTML = visibleOrders.map((order) => {
    const safeCustomer = escapeHtml(order.customer)
    const safeStatus = escapeHtml(order.status)
    const statusClass = ({ Paid: "paid", Pending: "pending", Refunded: "refunded" })[order.status] || "pending"
    const initials = safeCustomer.split(" ").map((part) => part[0]).slice(0, 2).join("")
    return `<tr>
      <td class="order-id">${escapeHtml(order.id)}</td>
      <td><div class="customer-cell"><span class="customer-avatar">${initials}</span><span><strong>${safeCustomer}</strong><small>${escapeHtml(order.email)}</small></span></div></td>
      <td class="order-date">${escapeHtml(order.date)}</td>
      <td class="order-total">${preciseCurrency.format(order.total)}</td>
      <td><span class="order-status status-${statusClass}">${safeStatus}</span></td>
    </tr>`
  }).join("")
}

const renderProducts = (products) => {
  const container = document.getElementById("top-products")
  const allowedSwatches = new Set(["product-swatch-terracotta", "product-swatch-sage", "product-swatch-blue", "product-swatch-amber"])
  container.innerHTML = products.map((product) => `<div class="product-row">
    <span class="product-swatch ${allowedSwatches.has(product.color) ? product.color : "product-swatch-sage"}" aria-hidden="true"></span>
    <span class="product-info"><strong>${escapeHtml(product.name)}</strong><small>${escapeHtml(product.sku)} · ${integer.format(product.units)} sold</small></span>
    <span class="stock-count ${product.stock < 15 ? "stock-low" : ""}">${integer.format(product.stock)} left</span>
  </div>`).join("")
}

const renderCharts = (data, period) => {
  const periodData = data.periods[period]
  const salesNode = document.querySelector("#sales-chart")
  const channelNode = document.querySelector("#channel-chart")
  if (!window.ApexCharts || !salesNode || !channelNode) return

  chartInstances.forEach((chart) => chart.destroy())
  chartInstances.length = 0

  const salesChart = new window.ApexCharts(salesNode, {
    series: [
      { name: "Sales", type: "area", data: periodData.trend.sales },
      { name: "Orders", type: "column", data: periodData.trend.orders }
    ],
    chart: { type: "line", height: 285, toolbar: { show: false }, fontFamily: "Nunito, sans-serif", animations: { speed: 450 } },
    colors: ["#247b72", "#e5a944"],
    stroke: { curve: "smooth", width: [3, 0] },
    fill: { type: ["gradient", "solid"], opacity: [0.18, 0.9], gradient: { shadeIntensity: 0.4, opacityFrom: 0.28, opacityTo: 0.02, stops: [0, 90, 100] } },
    plotOptions: { bar: { columnWidth: "35%", borderRadius: 4 } },
    dataLabels: { enabled: false },
    grid: { borderColor: "#edf0ef", strokeDashArray: 4, padding: { left: 8, right: 8 } },
    xaxis: { categories: periodData.trend.labels, axisBorder: { show: false }, axisTicks: { show: false }, labels: { style: { colors: "#89938f", fontSize: "11px" } } },
    yaxis: [
      { labels: { formatter: (value) => `$${Math.round(value / 1000)}k`, style: { colors: "#89938f", fontSize: "11px" } } },
      { opposite: true, labels: { show: false } }
    ],
    legend: { position: "top", horizontalAlign: "right", fontSize: "12px", markers: { radius: 8 } },
    tooltip: { shared: true, y: { formatter: (value, { seriesIndex }) => seriesIndex === 0 ? preciseCurrency.format(value) : `${integer.format(value)} orders` } }
  })

  const channelChart = new window.ApexCharts(channelNode, {
    series: data.channels.map((channel) => channel.value),
    labels: data.channels.map((channel) => channel.name),
    chart: { type: "donut", height: 220, fontFamily: "Nunito, sans-serif" },
    colors: data.channels.map((channel) => channel.color),
    stroke: { width: 3, colors: ["#fff"] },
    dataLabels: { enabled: false },
    legend: { show: false },
    plotOptions: { pie: { donut: { size: "72%", labels: { show: true, total: { show: true, label: "Channels", formatter: () => "3" } } } } },
    tooltip: { y: { formatter: (value) => `${value}% of sales` } }
  })

  chartInstances.push(salesChart, channelChart)
  salesChart.render()
  channelChart.render()
  setMetric("sales-chart-total", currency.format(periodData.metrics.sales))
  document.getElementById("channel-legend").innerHTML = data.channels.map((channel) => `<div class="legend-row"><span class="legend-label"><i style="--legend-color:${channel.color}"></i>${channel.name}</span><strong>${channel.value}%</strong></div>`).join("")
}

const downloadCsv = (orders) => {
  const columns = ["id", "customer", "email", "date", "total", "status", "channel"]
  const escapeValue = (value) => `"${String(value).replaceAll('"', '""')}"`
  const csv = [columns.join(","), ...orders.map((order) => columns.map((column) => escapeValue(order[column])).join(","))].join("\r\n")
  const link = document.createElement("a")
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
  link.download = "commerce-orders.csv"
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

const startDashboard = async () => {
  try {
    const response = await fetch("./assets/static/data/commerce-dashboard.json")
    if (!response.ok) throw new Error(`Request failed: ${response.status}`)
    const data = await response.json()
    let activeStatus = "all"
    const periodSelect = document.getElementById("period-select")
    const searchInput = document.getElementById("order-search")

    const updatePeriod = () => {
      const metrics = data.periods[periodSelect.value].metrics
      setMetric("metric-sales", currency.format(metrics.sales))
      setMetric("metric-orders", integer.format(metrics.orders))
      setMetric("metric-aov", preciseCurrency.format(metrics.aov))
      setMetric("metric-returning", `${metrics.returning}%`)
      setMetric("metric-sales-change", `+${metrics.salesChange}%`)
      setMetric("metric-orders-change", `+${metrics.ordersChange}%`)
      setMetric("metric-aov-change", `+${metrics.aovChange}%`)
      setMetric("metric-returning-change", `+${metrics.returningChange}%`)
      renderCharts(data, periodSelect.value)
    }

    periodSelect.addEventListener("change", updatePeriod)
    searchInput.addEventListener("input", () => renderOrders(data.orders, activeStatus, searchInput.value))
    document.querySelectorAll(".status-tab").forEach((button) => {
      button.addEventListener("click", () => {
        activeStatus = button.dataset.status
        document.querySelectorAll(".status-tab").forEach((tab) => {
          const isActive = tab === button
          tab.classList.toggle("is-active", isActive)
          tab.setAttribute("aria-pressed", String(isActive))
        })
        renderOrders(data.orders, activeStatus, searchInput.value)
      })
    })
    document.getElementById("export-orders").addEventListener("click", () => downloadCsv(data.orders))
    renderOrders(data.orders, activeStatus, "")
    renderProducts(data.products)
    setMetric("inventory-health", data.inventoryHealth)
    updatePeriod()
  } catch (error) {
    console.error("Unable to load commerce dashboard data", error)
    document.getElementById("dashboard-error").classList.remove("d-none")
  }
}

startDashboard()