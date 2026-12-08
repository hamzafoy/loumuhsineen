import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID } from "@angular/core";
import { CommonModule, isPlatformBrowser } from "@angular/common";
import * as Highcharts from 'highcharts';
import { HighchartsChartModule } from "highcharts-angular";
import { Observable, Subject } from "rxjs";
import { HttpClient } from "@angular/common/http";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { LayoutService } from "../../services/layout.service";

@Component({
    selector: 'app-dashboards',
    templateUrl: './dashboards.component.html',
    styleUrls: ['./dashboards.component.css'],
    standalone: true,
    imports: [
        CommonModule,
        HighchartsChartModule,

        MatProgressSpinnerModule
    ]
})

export class DashboardsComponent implements OnInit, OnDestroy {

    constructor(private http: HttpClient, @Inject(PLATFORM_ID) private platformId: any, private layoutService: LayoutService) {}
    //Layout Service Methods
    get IsMobileViewport() {
        return this.layoutService.isMobile;
    }
    
    get IsTabletViewport() {
        return this.layoutService.isTablet;
    }

    get IsLaptopViewport() {
        return this.layoutService.isLaptop;
    }

    get IsLargeViewport() {
        return this.layoutService.isLarge;
    }

    get IsXLargeViewport() {
        return this.layoutService.isXLarge;
    }


    //Food Pantry Dashboard Config & Vars
    foodPantryOptions: Highcharts.Options = {
        chart: {
            height: 300,
            width: (this.IsMobileViewport || this.IsTabletViewport) ? 350 : 800,
            type: 'line'
        },
        title: {
            text: "Food Pantry Donations"
        },
        xAxis: {
            type: 'datetime',
            title: {
                text: "Month & Year"
            },
            labels: {
                enabled: true
            }
        },
        yAxis: [
            {
                title: { text: "Funds Donated" },
                labels: {
                    format: '${value:,.0f}'
                }
            },
            {
                visible: false,
                min: 0,
                max: 10
            }
        ],
        series: [],
        credits: {
            enabled: false
        },
        tooltip: {
            formatter: function () {
                return `
                <b>${this.series.name}</b><br/>
                $${this.y}
                `;
            }
        }
    }
    isFoodPantryLoading: boolean = true;
    totalFoodFunds: number = 0;
    totalFoodDonations: number = 0;
    // Highcharts configuration
    FPHighcharts: typeof Highcharts = Highcharts;
    FPchartRef!: Highcharts.Chart;
    FPchartCallback: Highcharts.ChartCallbackFunction = (chart) => {
        this.FPchartRef = chart;
    }
    FPupdateFlag: boolean = false;
    FPoneToOneFlag: boolean = true;



    //Convert Gift Dashboard Config & Vars
    convertsChartOptions: Highcharts.Options = {
        chart: {
            height: 300,
            width: (this.IsMobileViewport || this.IsTabletViewport) ? 350 : 800,
            type: 'column'
        },
        title: {
            text: 'Convert Gift Boxes Inventory'
        },
        xAxis: {
            title: {
                text: 'Gift Box Locations (Masaajid)'
            },
            labels: {
                enabled: false
            }
        },
        yAxis: [
            {
                title: { text: 'Number of Gift Boxes' }
            },
            {
                visible: false,
                min: 0,
                max: 10
            }
        ],
        series: [{
            name: 'GLIC',
            data: [],
            type: 'column',
            yAxis: 0
        },
        {
            name: 'AlNur',
            data: [],
            type: 'column',
            yAxis: 0
        },
        {
            name: 'MCC',
            data: [],
            type: 'column',
            yAxis: 0
        },
        {
            name: 'Masjid Bilal South',
            data: [],
            type: 'column',
            yAxis: 0
        },
        {
            name: 'River Road Masjid',
            data: [],
            type: 'column',
            yAxis: 0
        },
        {
            type: 'column',
            name: undefined,
            data: [95], // KPI
            yAxis: 1,   // 👈 separate axis
            color: 'transparent',
            showInLegend: false,
            enableMouseTracking: false,
            dataLabels: {
            enabled: true,
            align: 'right',
            verticalAlign: 'top',
            x: 50,
            y: -20,
            formatter: () => {
                return `<b style="font-size:16px">$${this.totalFunds}</b><br/><i style="font-size:12px">Funds</i><br/><b style="font-size:16px">${this.totalBoxes}</b><br/><i style="font-size:12px">Total Boxes</i>`;
            },
            useHTML: true,
            inside: true
            }
        }
        ],
        credits: {
            enabled: false
        },
        tooltip: {
            formatter: function () {
                return `
                <b>${this.series.name}</b><br/>
                # of Boxes: ${this.y}
                `;
            }
        }
    }
    totalBoxes: number = 0;
    totalFunds: number = 0;
    // Highcharts configuration
    Highcharts: typeof Highcharts = Highcharts;
    chartRef!: Highcharts.Chart;
    chartCallback: Highcharts.ChartCallbackFunction = (chart) => {
        this.chartRef = chart;
    }
    updateFlag: boolean = false;
    oneToOneFlag: boolean = true;
    isLoading: boolean = true;
    

    private destroy$ = new Subject<void>();

    ngOnInit(): void {
        //this.isBrowser = isPlatformBrowser(this.platformId);
        this.getConvertGiftBoxes().subscribe((data) => {
            data.value?.forEach((item: any, index: number) => {
                const value = item[0];
                const series = this.convertsChartOptions?.series?.[index] as any;
                if (series && index < 5) {
                    series.data.push(value);
                } else if (series && index == 5) {
                    this.totalBoxes = value;
                } else if (index == 6) {
                    this.totalFunds = value.toFixed(2);
                }
            })
            if (this.chartRef) {
                const kpiSeries = this.chartRef.series[4] as any;
                if (kpiSeries) {
                    kpiSeries.update({}, false);
                    this.chartRef.redraw();
                }
            }
            this.isLoading = false;
        });
        this.getFoodPantryData().subscribe((data) => {
            this.totalFoodFunds = Number(data.value?.[0]?.[0] ?? 0);
            this.totalFoodDonations = Number(data.value?.[1]?.[0] ?? 0);

            const timestamps = (data.value?.[2] ?? []) as number[];
            const fundValues = (data.value?.[3] ?? []) as number[];

            const dateToFunds = timestamps.map((timestamp: number, index: number) => [
                timestamp,
                Number(fundValues[index] ?? 0)
            ]);

            this.foodPantryOptions.xAxis = {
                type: 'datetime',
                title: {
                    text: 'Month & Year'
                },
                labels: {
                    format: '{value:%b %Y}'
                },
                min: timestamps[0],
                max: timestamps[timestamps.length - 1]
            }

            this.foodPantryOptions.series = [
              {
                type: 'line',
                name: 'Funds',
                data: dateToFunds,
                color: '#FF0000'
              },
              {
                type: 'column',
                name: 'KPI',
                data: [[timestamps[timestamps.length - 1], 10]],
                yAxis: 1,
                color: 'transparent',
                showInLegend: false,
                enableMouseTracking: false,
                dataLabels: {
                  enabled: true,
                  align: 'left',
                  verticalAlign: 'top',
                  x: -280,
                  y: -15,
                  formatter: () => `
                    <b style="font-size:16px">$${this.totalFoodFunds.toFixed(2)}</b>
                    <br/><i>Funds</i>
                    <br/><b style="font-size:16px">${this.totalFoodDonations}</b>
                    <br/><i>Total Donations</i>
                  `,
                  useHTML: true
                }
              }
            ];

            if (this.FPchartRef) {
                this.FPchartRef.update(this.foodPantryOptions, true, true);
            } else {
                this.FPupdateFlag = true;
            }
            this.isFoodPantryLoading = false;
        });

    }

    ngOnDestroy() {
        this.destroy$.next();
        this.destroy$.complete();
    }

    getConvertGiftBoxes(): Observable<any> {
            return this.http.get('https://script.google.com/macros/s/AKfycbxQDwmIW5CpNNMp6UgGTHJ9J6kFAYWFqyFNBcmWR3dp-vOmyRsfwcz9AMJdh3pMF7lt/exec');
    }

    getFoodPantryData(): Observable<any> {
        return this.http.get(`https://script.google.com/macros/s/AKfycbyPROGg0Wc1J8iudWuLrMU7erbStRA4XitcKcjbSIWvoxOPI_ztU6H8ZDioPALVAlw3/exec`);
    }

}